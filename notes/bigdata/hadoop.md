# Hadoop 的存储、调度与计算

用一次词频统计串起三个组件。HDFS 存输入文件和结果，YARN 分配运行任务所需的资源，MapReduce 规定数据如何拆分、分组与汇总。

## 一、HDFS

HDFS 适合对大文件进行顺序读写。大量小文件会增加元数据开销，频繁随机覆盖文件内容也不适合这种存储方式。

| 组件 | 工作内容 | 常见误解 |
| --- | --- | --- |
| NameNode | 管理目录树、权限及文件到块的映射 | 客户端读写数据不必经过 NameNode 转发 |
| DataNode | 存放块并处理实际读写，向 NameNode 报告块信息 | 副本位于不同节点，实际数量还受可用节点和策略限制 |
| SecondaryNameNode | 定期合并 `fsimage` 镜像和 `edits` 编辑日志，生成检查点 | 它不能自动接替故障的 NameNode。高可用使用 Active 和 Standby NameNode |

### 写入与读取

1. 写入时客户端向 NameNode 请求创建文件，按块获取目标节点，再通过 DataNode 管道写入副本。
2. 读取时客户端先获取块的位置，然后就近从 DataNode 读取。一个副本不可用时可尝试其他副本。
3. 用 `hdfs getconf -confKey dfs.blocksize` 查看默认块大小。文件可单独指定块大小，最后一块只存剩余数据。

## 二、MapReduce

例如求所有文件里的最大值。Mapper 可以先输出每个输入分片的局部最大值，统一使用同一个键，再由 Reducer 对这些候选值取最大值。若数据可能为负数，不能把局部最大值简单初始化成 0。

### 词频统计的数据流

![词频统计中的映射、排序和规约](../../imgs/wordcount.JPG)

先为每个词输出 `(词, 1)`，Shuffle 将同一个键的数据分到同一个 Reducer，并按键排序分组。Reducer 对每组求和。可用[Python Streaming 示例](mapreduce.md)对照每个阶段的输出。

## 三、YARN 与历史术语

- ResourceManager 统一分配集群资源，NodeManager 在各节点管理容器。
- 每个应用的 ApplicationMaster 申请资源并协调任务。MapReduce 作业结束后可到 JobHistory Server 查看任务耗时和失败记录。
- 旧资料中的 JobTracker、TaskTracker 属于 Hadoop 1.x。排查 YARN 集群时应看前述服务。

## 四、部署路径

单机练习从[伪分布式部署](hadoop_single.md)开始，多台机器使用[集群配置](hadoop_cluster.md)。涉及 ZooKeeper 和多种数据服务时再看[大数据环境部署](bigdata_deploy.md)。

[HDFS 用户指南](https://hadoop.apache.org/docs/stable/hadoop-project-dist/hadoop-hdfs/HdfsUserGuide.html) · [YARN 架构](https://hadoop.apache.org/docs/stable/hadoop-yarn/hadoop-yarn-site/YARN.html) · [http://blog.csdn.net/zhangliangzi/article/details/52071218](http://blog.csdn.net/zhangliangzi/article/details/52071218)
