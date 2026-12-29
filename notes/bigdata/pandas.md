# pandas 数据处理

做关联前先用 `df.dtypes` 核对键类型，再检查空值和重复键。预期多对一时可以在 `merge` 中设置 `validate="many_to_one"`，防止右表重复记录放大行数。完整例子见 [ETL](etl.md)。

## 一、安装

```bash
pip install pandas matplotlib -i https://pypi.tuna.tsinghua.edu.cn/simple
```

> #ImportError: No module named Tkinter

```bash
yum install -y tkinter tk-devel
apt install python-tk 
```

## 二、基本使用

> Series方法与DataFrame差不多，这里只介绍后者如何使用，前者相似。

> 版本注意：本文示例多来自 pandas 0.x / Python 2 时代。`ix`、`DataFrame.sort`、`read_csv(prefix=...)` 在 pandas 1.0+ 已移除，分别改用 `loc/iloc`、`sort_values`、`names`；`fillna(method='ffill')` 在 pandas 2.x 推荐改写为 `df.ffill()`。

```text
df = pd.DataFrame(np.arange(12).reshape(3,4),columns=['A', 'B', 'C', 'D'])

In [4]: df
Out[4]:
   A  B   C   D
0  0  1   2   3
1  4  5   6   7
2  8  9  10  11
axis=1（按列方向操作）、inplace=True（修改完数据，在原数据上保存）
```

### 1、按标签来删除列

```text
df.drop(['B','C'],axis=1,inplace=True)

   A   D
0  0   3
1  4   7
2  8  11
```

### 2、按序号来删除列

```text
x = [1,2]    #删除多列需给定列表，否则参数过多

df.drop(df.columns[x],axis=1,inplace=True)

   A   D
0  0   3
1  4   7
2  8  11
```

### 3、按序号来删除行

```text
df.drop([0,1],inplace=True)        #默认axis=0

   A  B   C   D
2  8  9  10  11
```

[使用Pandas&NumPy进行数据清洗的6大常用方法](http://bigdata.51cto.com/art/201804/569690.htm)

```python
import pandas as pd
import numpy as np

df = pd.DataFrame({"id":[1001,1002,1003,1004,1005,1006], 
 "date":pd.date_range('20130102', periods=6),
  "city":['Beijing ', 'SH', ' guangzhou ', 'Shenzhen', 'shanghai', 'BEIJING '],
 "age":[23,44,54,32,34,32],
 "category":['100-A','100-B','110-A','110-C','210-A','130-F'],
  "price":[1200,np.nan,2133,5433,np.nan,4432]},
  columns =['id','date','city','category','age','price'])
```

### 4、数据表信息查看

> 查看维度

```python
df.shape
```

> 数据表基本信息（维度、列名称、数据格式、所占空间等）

```python
df.info()
```

> 每一列数据的格式

```python
df.dtypes
```

> 某一列格式

```python
df['id'].dtype
```

> 空值

```python
df.isnull()
```

> 查看某一列的唯一值

```python
df['id'].unique()
```

> 查看数据表的值

```python
df.values 
```

> 查看列名称

```python
df.columns
```

> 查看前5行数据、后5行数据

```python
df.head() #默认前5行数据
df.tail()    #默认后5行数据
```

### 5、数据表清洗

> 用数字0填充空值

```python
df.fillna(value=0)
```

> 使用列price的均值对NA进行填充

```python
df['price'].fillna(df['price'].mean())
```

> 清除city字段的字符空格

```python
df['city']=df['city'].map(str.strip)
```

> 大小写转换

```python
df['city']=df['city'].str.lower()
```

> 更改数据格式

```python
df['price'].astype('int')    
```

> 更改列名称

```python
df.rename(columns={'category': 'category-size'}) 
```

> 删除后出现的重复值

```python
df['city'].drop_duplicates()
```

> 删除先出现的重复值

```python
df['city'].drop_duplicates(keep='last')
```

> 数据替换

```python
df['city'].replace('sh', 'shanghai')
```

> 返回的是个true或false的Series对象（掩码对象），进而筛选出我们需要的特定数据。

```python
df[df.isnull()]  

df[df.notnull()]
```

> 将所有含有nan项的row删除

```python
df.dropna()
```

> 按列方向筛选：只保留至少有 3 个非 NaN 值的列

```python
df.dropna(axis=1,thresh=3)
```

> 将全部项都是nan的row删除

```python
df.dropna(how='all')
```

> 注意：dropna() 会删除含 NaN 的行；data[data.notnull()] 只是把 NaN 位置掩码为 NaN，并不删行，两者结果不同。

> 填充无效值

```python
df.fillna(0)
```

> 按列名填充：名为 1 的列填 0，名为 2 的列填 0.5（键是列标签，不是位置）

```python
df.fillna({1:0, 2:0.5})
```

> 沿行方向用前一个值填充 NaN（pandas 2.x 推荐 df.ffill()）

```python
df.fillna(method='ffill')
```

> 删除行

```python
print(frame.drop(['a']))
```

> 删除列，drop函数默认删除行，列需要加axis = 1

```python
print(frame.drop(['Ohio'], axis = 1))
```

### 6、数据预处理

```python
df1=pd.DataFrame({"id":[1001,1002,1003,1004,1005,1006,1007,1008], 
"gender":['male','female','male','female','male','female','male','female'],
"pay":['Y','N','Y','Y','N','Y','N','Y',],
"m-point":[10,12,20,40,40,40,30,20]})
```

> 数据表合并

```python
df_inner=pd.merge(df,df1,how='inner')  # 匹配合并，交集
df_left=pd.merge(df,df1,how='left')        #
df_right=pd.merge(df,df1,how='right')
df_outer=pd.merge(df,df1,how='outer')  #并集
```

> 设置索引列

```python
df_inner.set_index('id')
```

> 按照特定列的值排序

```python
df_inner.sort_values(by=['age'])
```

> 按照索引列排序

```python
df_inner.sort_index()
```

> 如果price列的值>3000，group列显示high，否则显示low

```python
df_inner['group'] = np.where(df_inner['price'] > 3000,'high','low')
```

> 对复合多个条件的数据进行分组标记

```python
df_inner.loc[(df_inner['city'] == 'beijing') & (df_inner['price'] >= 4000), 'sign']=1
```

> 对category字段的值依次进行分列，并创建数据表，索引值为df_inner的索引列，列名称为category和size

```python
split = pd.DataFrame((x.split('-') for x in df_inner['category']),index=df_inner.index,columns=['category','size'])
```

> 将完成分裂后的数据表和原df_inner数据表进行匹配

```python
df_inner=pd.merge(df_inner,split,right_index=True, left_index=True)
```

### 7、数据提取

> 主要用到的三个函数：loc,iloc和ix，loc函数按标签值进行提取，iloc按位置进行提取，ix可以同时按标签和位置进行提取。 

> 版本注意：ix 已在 pandas 1.0 移除，混合提取请改用 loc/iloc。

> 按索引提取单行的数值

```python
df_inner.loc[3]
```

> 按索引提取区域行数值

```python
df_inner.iloc[0:5]
```

> 重设索引

```python
df_inner.reset_index()
```

> 设置日期为索引

```python
df_inner=df_inner.set_index('date') 
```

> 提取4日之前的所有数据

```python
df_inner[:'2013-01-04']
```

> 使用iloc按位置区域提取数据

```python
df_inner.iloc[:3,:2] #冒号前后的数字不再是索引的标签名称，而是数据所在的位置，从0开始，前三行，前两列。
```

> 使用iloc按位置单独提取数据

```python
df_inner.iloc[[0,2,5],[4,5]] #提取第0、2、5行，4、5列
```

> 使用ix按索引标签和位置混合提取数据

```python
df_inner.ix[:'2013-01-03',:4] #2013-01-03号之前，前四列数据
```

> 判断city列的值是否为北京

```python
df_inner['city'].isin(['beijing'])
```

> 判断city列里是否包含beijing和shanghai，然后将符合条件的数据提取出来

```python
df_inner.loc[df_inner['city'].isin(['beijing','shanghai'])] 
```

> 提取前三个字符，并生成数据表

```python
pd.DataFrame(df_inner['category'].str[:3])
```

### 8、数据筛选

> 使用与、或、非三个条件配合大于、小于、等于对数据进行筛选，并进行计数和求和。 

> 使用“与”进行筛选

```python
df_inner.loc[(df_inner['age'] > 25) & (df_inner['city'] == 'beijing'), ['id','city','age','category','gender']]
```

> 使用“或”进行筛选

```python
df_inner.loc[(df_inner['age'] > 25) | (df_inner['city'] == 'beijing'), ['id','city','age','category','gender']].sort_values(by=['age'])
```

> 使用“非”条件进行筛选

```python
df_inner.loc[(df_inner['city'] != 'beijing'), ['id','city','age','category','gender']].sort_values(by=['id'])
```

> 对筛选后的数据按city列进行计数

```python
df_inner.loc[(df_inner['city'] != 'beijing'), ['id','city','age','category','gender']].sort_values(by=['id']).city.count()
```

> 使用query函数进行筛选

```python
df_inner.query('city == ["beijing", "shanghai"]')
```

> 对筛选后的结果按price进行求和

```python
df_inner.query('city == ["beijing", "shanghai"]').price.sum()
```

### 9、数据汇总
> 主要函数是groupby和pivot_table

> 对所有的列进行计数汇总

```python
df_inner.groupby('city').count()
```

> 按城市对id字段进行计数

```python
df_inner.groupby('city')['id'].count()
```

> 对两个字段进行汇总计数

```python
df_inner.groupby(['city','size'])['id'].count()
```

> 对city字段进行汇总，并分别计算price的合计和均值

```python
df_inner.groupby('city')['price'].agg([len,np.sum, np.mean]) 
```

### 10、数据统计
> 数据采样，计算标准差，协方差和相关系数 

> 简单的数据采样

```python
df_inner.sample(n=3) 
```

> 手动设置采样权重

```python
weights = [0, 0, 0, 0, 0.5, 0.5]
df_inner.sample(n=2, weights=weights) 
```

> 采样后不放回

```python
df_inner.sample(n=6, replace=False) 
```

> 采样后放回

```python
df_inner.sample(n=6, replace=True)
```

> 数据表描述性统计

```python
df_inner.describe().round(2).T #round函数设置显示小数位，T表示转置
```

> 计算列的标准差

```python
df_inner['price'].std()
```

> 计算两个字段间的协方差

```python
df_inner['price'].cov(df_inner['m-point']) 
```

> 数据表中所有字段间的协方差

```python
df_inner.cov()
```

> 两个字段的相关性分析

```python
df_inner['price'].corr(df_inner['m-point']) #相关系数在-1到1之间，接近1为正相关，接近-1为负相关，0为不相关
```

> 数据表的相关性分析

```python
df_inner.corr()
```

### 11、数据输出
> 分析后的数据可以输出为xlsx格式和csv格式 

> 写入Excel

```python
df_inner.to_excel('excel_to_python.xlsx', sheet_name='bluewhale_cc') 
```

> 写入到CSV

```python
df_inner.to_csv('excel_to_python.csv') 
```

## 三、实例

> Python 2 + pandas 0.x 旧例：`print` 语句、`ix`、`read_csv(prefix=...)` 在新版中不可用，分别改为 `print()`、`loc/iloc`、`names=...`。另外示例把第 7 列命名为 score，按 [Hive 笔记](hive.md)中 film.csv 的列序该列是“票房/万”，评分在第 8 列，以实际文件为准（待核实）。

```python
# -*- coding: UTF-8 -*-

import pandas as pd

name = []
score = []

with open('film_log3.csv','r') as film_data:
  for i in film_data:
    name.append(i.split(';')[0])
    score.append(i.split(';')[7])

#print name[0]
movie = pd.DataFrame({'nameinfo':name,'scoreinfo':score})

print movie.head()
movie = pd.read_csv('film_log3.csv',prefix='tmp',header=None)

#print movie
movie_split = pd.DataFrame((x.split(';') for x in movie.tmp0),index=movie.index,columns=['name','2','3','4','5','6','7','score','9'])

movie = movie_split.ix[:,[0,7]]

#movie.to_csv('out.csv')

#print movie[0:1]
#[df['列名'].isin([相应的值])]

print movie
```
