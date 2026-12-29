# SQLAlchemy 数据库连接与 ORM

先用 `SELECT 1` 验证数据库连接，再确认连接的库和表。将一次业务写入放在明确的事务边界内。下面保留早期驱动与 ORM 写法，升级前先确认 SQLAlchemy 主版本。

> 主体示例为 Python 2 / SQLAlchemy 1.x 时代的历史记录（print 语句、easy_install、MySQL-python 等）。SQLAlchemy 1.4/2.0 的主要变化：原始 SQL 需用 `text()` 包裹；`query.get()` 改用 `session.get()`；`declarative_base` 移入 `sqlalchemy.orm`；字符串形式的过滤条件被移除。新项目参考文末「四、现代写法对照」一节。

## 一、安装

```bash
pip install sqlalchemy
```

> 下面的 apt/easy_install 步骤为旧 Debian / Python 2 时代记录：easy_install 已废弃，改用 pip；MySQL-python 只支持 Python 2，Python 3 可用 PyMySQL 或 mysqlclient；`libmysqlclient15-dev` 为旧包名，现行 Debian/Ubuntu 对应 `default-libmysqlclient-dev`。

### 1、安装mysql

```bash
apt-get install mysql-server
apt-get install mysql-client
apt-get install libmysqlclient15-dev
```

### 2、安装python-mysqldb

```bash
apt-get install python-mysqldb
```

### 3、easy_install

```bash
wget http://peak.telecommunity.com/dist/ez_setup.py
python ez_setup.py
```

### 4、MySQL-python

```bash
easy_install MySQL-Python
```

### 5、SQLAlchemy

```bash
easy_install SQLAlchemy
```

### 6、导包测试

```bash
vim test.py
```

```python
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
```

## 二、连接与建表

> DB_CONNECT_STRING 连接数据库的路径，mysql+mysqldb 指定使用MySQL-Python来连接，“ooxx”是使用的数据库名（可省略），“charset”指定了连接时使用的字符集（可省略）。

```python
DB_CONNECT_STRING = 'mysql+mysqldb://root:<password>@localhost/ooxx?charset=utf8'
```

> create_engine() 会返回一个数据库引擎，echo 参数为 True 时，会显示每条执行的 SQL 语句，生产环境下可关闭。

```python
engine = create_engine(DB_CONNECT_STRING, echo=True)
```

> sessionmaker() 会生成一个数据库会话类。这个类的实例可以当成一个数据库连接，它同时还记录了一些查询的数据，并决定什么时候执行 SQL 语句。由于 SQLAlchemy 自己维护了一个数据库连接池（默认 5 个连接），因此初始化一个会话的开销并不大。对 Tornado 而言，可以在 BaseHandler 的 initialize() 里初始化：

```python
DB_Session = sessionmaker(bind=engine)
session = DB_Session()
```

历史示例（Python 2 / SQLAlchemy 1.x；1.4/2.0 中原始 SQL 需写成 `session.execute(text('...'))`）：

```python
session.execute('create database abc')
print session.execute('show databases').fetchall()
session.execute('use abc')
# 建 user 表的过程略

print session.execute('select * from user where id = 1').first()
print session.execute('select * from user where id = :id', {'id': 1}).first()
```

### 1、定义一个表

```python
from sqlalchemy import Column
from sqlalchemy.types import CHAR, Integer, String
from sqlalchemy.ext.declarative import declarative_base  # 1.4 起推荐 from sqlalchemy.orm import declarative_base

BaseModel = declarative_base()
def init_db():
    BaseModel.metadata.create_all(engine)
def drop_db():
    BaseModel.metadata.drop_all(engine)

class User(BaseModel):
    __tablename__ = 'user'
    id = Column(Integer, primary_key=True)
    name = Column(CHAR(30)) # or Column(String(30))
init_db()
```

```python
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy import Column,Integer,String
from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine

# DB_CONNECT_STRING = 'mysql+mysqldb://root:<password>@localhost/ooxx?charset=utf8'

DB_CONNECT_STRING = 'mysql+mysqldb://root:<password>@<db-host>/test'
engine = create_engine(DB_CONNECT_STRING,echo=True)
DB_Session = sessionmaker(bind=engine)
session = DB_Session()

Base = declarative_base()

# BaseModel.metadata.create_all(engine) 会找到 BaseModel 的所有子类，并在数据库中建立这些表

class User(Base):
  # __tablename__ 属性就是数据库中该表的名称
  __tablename__ = 'user'
  id = Column(Integer,primary_key=True)
  name = Column(String)
  fullname = Column(String(30))
  password = Column(String(30))

# name = Column(CHAR(30))

ed_user = User(name='ll',fullname='lil',password='<password>')

session.add(ed_user)
session.commit()

query = session.query(User)
```

## 三、查询与增删改

### 1、显示SQL 语句

```python
print(query)            # 查询对象
print(query.statement)  # 对应的 SQL 语句
```

### 2、遍历时查询

```python
for user in query:
    print(user.name)
```

### 3、返回的是一个类似列表的对象

```python
print(query.all())

print(query.first().name) # 记录不存在时，first() 会返回 None
```

### 4、常用查询操作（历史写法）

以下为 Python 2 / SQLAlchemy 1.x 写法。字符串条件（如 `filter('id = 2')`）、`query.get()`、`session.query('id')` 在 2.0 已移除，分别改用列表达式、`session.get(User, 2)`、`select(User.id)`。

```python
from sqlalchemy import or_, not_, func

# print(query.one().name) # 不存在，或有多行记录时会抛出异常

print query.filter(User.id == 2).first().name
print query.get(2).name # 以主键获取，等效于上句
print query.filter('id = 2').first().name # 支持字符串（2.0 已移除）
query2 = session.query(User.name)
print query2.all() # 每行是个元组
print query2.limit(1).all() # 最多返回 1 条记录
print query2.offset(1).all() # 从第 2 条记录开始返回
print query2.order_by(User.name).all()
print query2.order_by('name').all()
print query2.order_by(User.name.desc()).all()
print query2.order_by('name desc').all()
print session.query(User.id).order_by(User.name.desc(), User.id).all()
print query2.filter(User.id == 1).scalar() # 如果有记录，返回第一条记录的第一个元素
print session.query('id').select_from(User).filter('id = 1').scalar()
print query2.filter(User.id > 1, User.name != 'a').scalar() # and
query3 = query2.filter(User.id > 1) # 多次拼接的 filter 也是 and
query3 = query3.filter(User.name != 'a')
print query3.scalar()
print query2.filter(or_(User.id == 1, User.id == 2)).all() # or
print query2.filter(User.id.in_((1, 2))).all() # in
query4 = session.query(User.id)
print query4.filter(User.name == None).scalar()
print query4.filter('name is null').scalar()
print query4.filter(not_(User.name == None)).all() # not
print query4.filter(User.name != None).all()
print query4.count()
print session.query(func.count('*')).select_from(User).scalar()
print session.query(func.count('1')).select_from(User).scalar()
print session.query(func.count(User.id)).scalar()
print session.query(func.count('*')).filter(User.id > 0).scalar() # filter() 中包含 User，因此不需要指定表
print session.query(func.count('*')).filter(User.name == 'a').limit(1).scalar() == 1 # 可以用 limit() 限制 count() 的返回数
print session.query(func.sum(User.id)).scalar()
print session.query(func.now()).scalar() # func 后可以跟任意函数名，只要该数据库支持
print session.query(func.current_timestamp()).scalar()
print session.query(func.md5(User.name)).filter(User.id == 1).scalar()
query.filter(User.id == 1).update({User.name: 'c'})
user = query.get(1)
print user.name
user.name = 'd'
session.flush() # 写数据库，但并不提交
print query.get(1).name
session.delete(user)
session.flush()
print query.get(1)
session.rollback()
print query.get(1).name
query.filter(User.id == 1).delete()
session.commit()
print query.get(1)
```

### 5、query() 的参数与迭代

通过Session的query()方法创建一个查询对象。这个函数的参数数量是可变的，参数可以是任何类或者是类的描述的集合。下面是一个迭代输出User类的例子：

```python
for instance in session.query(User).order_by(User.id):
    print(instance.name, instance.fullname)
```

Query也支持ORM描述作为参数。任何时候，多个类的实体或者是基于列的实体表达都可以作为query()函数的参数，返回类型是元组：

```python
for name, fullname in session.query(User.name, User.fullname):
    print(name, fullname)
```

### 6、常用过滤操作

使用关键字变量过滤查询结果，filter 和 filter_by都适用。使用很简单，下面列出几个常用的操作：

```python
query.filter(User.name == 'ed') #equals
query.filter(User.name != 'ed') #not equals
query.filter(User.name.like('%ed%')) #LIKE
query.filter(User.name.in_(['ed','wendy', 'jack'])) #IN
query.filter(User.name.in_(session.query(User.name).filter(User.name.like('%ed%')))) #IN（子查询，原例漏了右括号）
query.filter(~User.name.in_(['ed','wendy', 'jack'])) #not IN
query.filter(User.name == None) #is None
query.filter(User.name != None) #not None
from sqlalchemy import and_
query.filter(and_(User.name =='ed',User.fullname =='Ed Jones')) # and
query.filter(User.name == 'ed',User.fullname =='Ed Jones') # and
query.filter(User.name == 'ed').filter(User.fullname == 'Ed Jones') # and
from sqlalchemy import or_
query.filter(or_(User.name =='ed', User.name =='wendy')) #or
query.filter(User.name.match('wendy')) #match（全文匹配，取决于数据库支持）
```

## 四、现代写法对照（SQLAlchemy 2.x / Python 3）

```bash
pip install SQLAlchemy PyMySQL
```

```python
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker

engine = create_engine(
    "mysql+pymysql://root:<password>@localhost/ooxx?charset=utf8mb4", echo=True
)
DB_Session = sessionmaker(bind=engine)
session = DB_Session()

with engine.connect() as conn:
    print(conn.execute(text("SELECT 1")).scalar())

Base = declarative_base()
# 按主键取行：session.get(User, 2)（替代 query.get(2)）
```

[SQLAlchemy 官方文档](https://docs.sqlalchemy.org/)