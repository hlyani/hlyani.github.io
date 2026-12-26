# Hadoop Streaming 与 Python MapReduce

把词频统计和电影筛选放在同一条流水线中。Mapper 负责把每条记录变成键和值，排序把相同的键排到一起，Reducer 再按键求和。先在本地验证，两个脚本都从标准输入读取数据。

## mapper.py

默认按空白分词，区分大小写，标点保留。指定 `film` 时仅比较分号前的片名，这个例子假定字段里没有带引号的分号。

```python
import sys

film_mode = sys.argv[1:] == ["film"]
for line in sys.stdin:
    if film_mode:
        title = line.partition(";")[0].strip()
        if title == "惊天魔盗团2":
            print(title, 1, sep="\t")
    else:
        for word in line.split():
            print(word, 1, sep="\t")
```

## reducer.py

`itertools.groupby` 只会合并连续的同名键。直接把 Mapper 的输出传过来可能得到多行相同的单词。这里用制表符分隔键和值，便于保留片名中的空格。

```python
import sys
from itertools import groupby
from operator import itemgetter

rows = (line.rstrip("\n").split("\t", 1) for line in sys.stdin)
for key, group in groupby(rows, key=itemgetter(0)):
    print(key, sum(int(value) for _, value in group), sep="\t")
```

## 本地核对结果

把上面的代码分别存为同名脚本。在 Bash 中执行下面两条管道，`sort` 用于模拟集群的排序阶段。

```bash
printf 'hello\nhello world\nworld hi\nhi world\n' |
  python3 mapper.py | LC_ALL=C sort | python3 reducer.py

printf '惊天魔盗团2;2016\n其他;2015\n惊天魔盗团2;2016\n' |
  python3 mapper.py film | LC_ALL=C sort | python3 reducer.py
```

第一组应得到 `hello = 2`、`hi = 2`、`world = 3`。第二组只输出 `惊天魔盗团2`，计数为 `2`。空输入应没有输出。

## 提交到 Hadoop

下面沿用 Hadoop 2.7.3 的目录。先确认实际 JAR 文件名、各节点的 Python 3 环境和 HDFS 输入路径。输出目录必须尚不存在，重复试验时换一个目录名。

```bash
hadoop jar "$HADOOP_HOME/share/hadoop/tools/lib/hadoop-streaming-2.7.3.jar" \
  -files mapper.py,reducer.py \
  -mapper "python3 mapper.py" \
  -reducer "python3 reducer.py" \
  -input /data/input \
  -output /data/wordcount-01
hdfs dfs -cat '/data/wordcount-01/part-*'
```

统计电影时将 Mapper 命令改为 `python3 mapper.py film`，同时换成对应的数据目录。排查时把日志写到 `sys.stderr`，标准输出中的日志也会被当作数据处理。

参阅 [Hadoop Streaming 手册](https://hadoop.apache.org/docs/stable/hadoop-streaming/HadoopStreaming.html) 和 [原始示例](https://www.cnblogs.com/kaituorensheng/p/3826114.html)。
