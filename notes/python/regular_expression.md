# Python 正则表达式与匹配示例

提取子串用 `re.search`，要求整个输入符合格式时用 `re.fullmatch`。先为同一个表达式准备正常值、空串和带前后缀的反例。匹配失败返回 `None`，取分组前要判断。

## 一、常用元字符和语法


下表按 Python 3 的 `str` 模式说明，默认启用 Unicode。写成原始字符串，例如 `r"\d+"`，可避免字符串字面量先解释反斜杠。

| 语法 | 说明 | 示例 | 匹配文本 |
| --- | --- | --- | --- |
| `.` | 默认匹配换行符以外的一个字符 | `a.c` | `abc` |
| `[...]` | 字符集合中的一个字符 | `a[bcd]e` | `abe`、`ace` |
| `\d`、`\D` | 十进制数字及其补集。限定 ASCII 数字用 `[0-9]` | `a\dc` | `a1c` |
| `\s`、`\S` | 空白字符及其补集 | `a\sc` | `a c` |
| `\w`、`\W` | Unicode 字母数字或下划线，及其补集 | `a\wc` | `a_c` |
| `*`、`+`、`?` | 前一项重复零次以上、一次以上、零或一次 | `abc?` | `ab`、`abc` |
| `{m}`、`{m,n}` | 重复指定次数或指定范围 | `ab{2,3}c` | `abbc`、`abbbc` |
| `^`、`$` | 字符串开头和结尾，`$` 也能匹配末尾换行前的位置。多行模式下按行匹配 | `^abc$` | `abc` |
| `\A`、`\Z` | 字符串的绝对开头和结尾 | `\Aabc\Z` | `abc` |
| `\b`、`\B` | 单词边界和非单词边界 | `a\b!bc`、`a\Bbc` | `a!bc`、`abc` |
| `(...)` | 捕获分组，可对整组重复 | `(abc){2}` | `abcabc` |
| `[\u4e00-\u9fff]` | 基本汉字区的一个字符，不能覆盖所有汉字 | `[\u4e00-\u9fff]+` | `笔记` |
| `[\s\S]*?` | 可跨行、非贪婪地匹配任意数量的字符 | `a[\s\S]*?c` | `a1c` |

用竖线表达备选项，例如 `r"abc|def"`。分组可以限制选择范围。

```python
import re

assert re.fullmatch(r"a(123|456)c", "a456c").group(1) == "456"
assert re.fullmatch(r"\w+", "笔记_01")
assert re.fullmatch(r"[0-9]+", "12a") is None
```

## 二、相关概念

### 1、数量词的贪婪模式和非贪婪模式

> 正则表达式通常用于在文本中查找匹配的字符串。

* 贪婪模式：总是尝试匹配尽可能多的字符。
* 非贪婪模式：总是尝试匹配尽可能少的字符。

> Python里数量词默认是贪婪的
>
> 例：正则表达式"ab*"，如果用于查找"abbbc"，将找到"abbb"。如果用非贪婪模式的数量词"ab\*?"，将找到"a"。

```text
源字符串：aa<div>test1</div>bb<div>test2</div>cc 

正则表达式一：<div>.*</div> # 贪婪模式

匹配结果一：<div>test1</div>bb<div>test2</div> 

正则表达式二：<div>.*?</div> # 非贪婪模式

匹配结果二：<div>test1</div>（这里指的是一次匹配结果，所以没包括<div>test2</div>） 
```

### 2、原生字符串

> 匹配一个数字的"\\d"可以写成r"\d"

### 3、flags

-   re.I(全拼：IGNORECASE): 忽略大小写（括号内是完整写法，下同）
-   re.M(全拼：MULTILINE): 多行模式，改变'^'和'$'的行为
-   re.S(全拼：DOTALL): 点任意匹配模式，改变'.'的行为
-   re.L(全拼：LOCALE): 使预定字符类 \w \W \b \B \s \S 取决于当前区域设定
-   re.U(全拼：UNICODE): 使预定字符类 \w \W \b \B \s \S \d \D 取决于unicode定义的字符属性
-   re.X(全拼：VERBOSE): 详细模式。这个模式下正则表达式可以是多行，忽略空白字符，并可以加入注释。

> Python 3 的 `str` 模式默认按 Unicode 匹配，`re.U` 已无实际作用；`re.L` 只适用于 bytes 模式。

### 4、group

> 除了简单地判断是否匹配之外，正则表达式还有提取子串的强大功能。用`()`表示的就是要提取的分组（Group）。比如：`^(\d{3})-(\d{3,8})$`分别定义了两个组，可以直接从匹配的字符串中提取出区号和本地号码 

```python
m = re.match(r'^(\d{3})-(\d{3,8})$', '010-12345')
print(m.group(0))
print(m.group(1))
print(m.group(2))

# 010-12345
# 010
# 12345
```

## 三、常用方法

### 1、match

>  re.match 尝试从字符串的起始位置匹配一个模式，如果不是起始位置匹配成功的话，match()就返回none。 

```python
print(re.match('com', 'www.test.com'))
# None
```

### 2、search

>   扫描整个字符串并返回第一个成功的匹配 

```python
print(re.search('www', 'www.test.com').span()) 
# (0, 3)
```

### 3、findall

>  在字符串中找到正则表达式所匹配的所有子串，并返回一个列表，如果没有找到匹配的，则返回空列表。 

```python
import re
 
p = re.compile(r'\d+')
print(p.findall('one1two2three3four4'))
 
### output ###
# ['1', '2', '3', '4']
```

### 4、sub

>  sub用于替换字符串中的匹配项 

```python
phone = "2004-959-559 # 这是一个电话号码"
 
# 删除注释
num = re.sub(r'#.*$', "", phone)
print ("电话号码 : ", num)
```

### 5、split

>  split 方法按照能够匹配的子串将字符串分割后返回列表 

```python
re.split(r'\W+', 'runoob, runoob, runoob.')
# ['runoob', 'runoob', 'runoob', '']
```

### 6、compile

>  compile 函数用于编译正则表达式，生成一个正则表达式（ Pattern ）对象，供 match() 和 search() 这两个函数使用。 
>
>  如果一个正则表达式要重复使用几千次，出于效率的考虑，我们可以预编译该正则表达式 

```python
# 编译
tele = re.compile(r'^(\d{3})-(\d{3,8})$')
# 使用：
print(tele.match('010-12345').groups())
```

### 7、finditer

>  和 findall 类似，在字符串中找到正则表达式所匹配的所有子串，并把它们作为一个迭代器返回 

```python
it = re.finditer(r"\d+","12a32bc43jf3") 
for match in it: 
    print (match.group() )
```
