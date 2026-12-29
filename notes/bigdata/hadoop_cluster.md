# Hadoop 集群搭建

示例沿用 Hadoop 2.x（非 HA）。若只有一台机器，按[单机伪分布式部署](hadoop_single.md)操作。这里的副本数 `1` 仅供实验，多节点需结合可用 DataNode 数量和容错要求配置。主机名和地址应在各节点一致。需要 NameNode/ResourceManager 高可用及 Hive 时，参见[大数据环境部署](bigdata_deploy.md)（另一套版本与目录，勿混用）。

## 1、解压相关软件包

```bash
tar -zxvf jdk1.8.0_111.tar.gz
tar -zxvf hadoop-2.7.3.tar.gz
tar -zxvf zookeeper-3.4.9.tar.gz
tar -zxvf hbase-1.2.3.tar.gz
```

## 2、增加环境变量

```bash
vim /etc/profile
```

```bash
export JAVA_HOME=/opt/jdk1.8.0_111
export HADOOP_HOME=/opt/hadoop-2.7.3
export ZOOKEEPER_HOME=/opt/zookeeper-3.4.9
export HBASE_HOME=/opt/hbase-1.2.3
export PATH=$PATH:$JAVA_HOME/bin:$HADOOP_HOME/bin:$HADOOP_HOME/sbin:$ZOOKEEPER_HOME/bin:$HBASE_HOME/bin
```

## 3、编辑hosts

```bash
vim /etc/hosts
```

```text
<hadoop1 的 IP> hadoop1
```

## 4、配置hadoop

```bash
cd hadoop-2.7.3/etc/hadoop
```

## 5、编辑hadoop-env.sh

在各节点的 `hadoop-env.sh` 中设置 `export JAVA_HOME=/opt/jdk1.8.0_111`。这是本次 Hadoop 2.7.3 实验的安装路径，实际值以本机 JDK 为准。分发配置后在每个节点验证。

```bash
. ./hadoop-env.sh
"$JAVA_HOME/bin/java" -version
```

## 6、将 slave 的主机名写入到该文件

```bash
vim slaves
```

```text
hadoop2
hadoop3
```

## 7、编辑core-site.xml

```bash
vim core-site.xml
```

```xml
<configuration>
  <property>
    <name>fs.defaultFS</name>
    <value>hdfs://hadoop1:9000</value>
  </property>
  <property>		
    <name>hadoop.tmp.dir</name>
    <value>file:/usr/local/hadoop/tmp</value>
    <description>Abase for other temporary directories.</description>
  </property>
</configuration>
```

## 8、编辑hdfs-site.xml

```bash
vim hdfs-site.xml
```

```xml
<configuration>
  <property>
    <name>dfs.namenode.http-address</name>
      <value>hadoop1:50070</value>
  </property>
  <property>
    <name>dfs.namenode.secondary.http-address</name>
      <value>hadoop1:50090</value>
  </property>
  <property>
    <name>dfs.replication</name>
      <value>1</value>
  </property>
  <property>
    <name>dfs.namenode.name.dir</name>
      <value>file:/usr/local/hadoop/tmp/dfs/name</value>
  </property>
  <property>
    <name>dfs.datanode.data.dir</name>
      <value>file:/usr/local/hadoop/tmp/dfs/data</value>
  </property>
</configuration>
```

## 9、编辑mapred-site.xml

```bash
vim mapred-site.xml
```

```xml
<configuration>
  <property>
    <name>mapreduce.framework.name</name>
    <value>yarn</value>
  </property>
  <property>
    <name>mapreduce.jobhistory.address</name>
    <value>hadoop1:10020</value>
  </property>
  <property>
    <name>mapreduce.jobhistory.webapp.address</name>
    <value>hadoop1:19888</value>
  </property>
</configuration>
```

## 10、编辑yarn-site.xml

```bash
vim yarn-site.xml
```

```xml
<configuration>
  <property>
    <name>yarn.resourcemanager.hostname</name>
    <value>hadoop1</value>
  </property>
  <property>
    <name>yarn.nodemanager.aux-services</name>
    <value>mapreduce_shuffle</value>
  </property>
</configuration>
```

## 11、拷贝hadoop所有配置到所有其他节点

## 12、启动hadoop

> 首次启动需要先在 master 节点上执行 namenode 的格式化操作

```bash
hdfs namenode -format
```

> 成功的话，会看到 “successfully formatted” 和 “Exitting with status 0” 的提示，若为 “Exitting with status 1” 则是出错。

> 完成 Hadoop 格式化后，在 namenode 节点上启动 Hadoop 各个服务

```bash
start-dfs.sh
```

```text
jps 输出示例：
58993 NameNode
59601 Jps
59459 SecondaryNameNode
59304 DataNode
```

```bash
start-yarn.sh
```

```text
jps 输出示例：
58993 NameNode
59649 ResourceManager
59459 SecondaryNameNode
60070 Jps
59767 NodeManager
59304 DataNode
```

```bash
mr-jobhistory-daemon.sh start historyserver
```

```text
jps 输出示例：
58993 NameNode
59649 ResourceManager
60147 Jps
59459 SecondaryNameNode
59767 NodeManager
59304 DataNode
60108 JobHistoryServer
```

> 通过命令 jps 可以查看各个节点所启动的进程。正确的话，在 Master 节点上可以看到
> NameNode,ResourceManager,SecondaryNameNode,JobHistoryServer 进程。
> 在 Slave 节点可以看到 DataNode 和 NodeManager 进程。

> 另外还需要在 Master 节点上通过命令 hdfs dfsadmin -report
> 查看 DataNode 是否正常启动，如果 Live datanode 不为 0，则说明集群启动成功，

* NameNode结点                http://hadoop1:50070
* SecondaryNameNode    http://hadoop1:50090

## 13、系统启动正常后，跑个程序试试

```bash
mkdir input
cd input
echo "hello world">test1.txt
echo "hello hadoop">test2.txt
cd ..
hdfs dfs -put input in
hadoop jar /opt/hadoop-2.7.3/share/hadoop/mapreduce/hadoop-mapreduce-examples-2.7.3.jar wordcount in out
hdfs dfs -cat out/*
```

原文此处使用 Hadoop 0.20.2 的示例 jar 和已废弃的 `hadoop dfs` 命令，已按本文 2.7.3 环境更正。更多 HDFS 操作见[单机伪分布式部署](hadoop_single.md)第 18 节。

## 14、Hadoop配置文件说明

运行方式由配置文件决定；`hadoop.tmp.dir` 未配置时默认落在 /tmp 下，重启可能被清理导致需要重新 format。完整说明见[单机伪分布式部署](hadoop_single.md)第 16 节的“Hadoop配置文件说明”。

## 15、配置zookeeper

```bash
cd zookeeper-3.4.9/conf
mv zoo_sample.cfg zoo.cfg
```

编辑 `zoo.cfg`（vim zoo.cfg），设置数据目录并登记集群成员：

```properties
dataDir=/opt/zookeeper-3.4.9/data

server.0=hadoop1:2888:3888
server.1=hadoop2:2888:3888
server.2=hadoop3:2888:3888
```

> 接下来分别在 hadoop1、hadoop2、hadoop3 节点上的/opt/zookeeper-3.4.9/data 目录下创建一
> 个名为 myid 的文件，并在hadoop1节点上的 myid 文件里输入 0，在hadoop2节点上的myid输入
> 1，在hadoop3节点上的 myid 文件里输入 2

```bash
mkdir /opt/zookeeper-3.4.9/data
echo 0 >> /opt/zookeeper-3.4.9/data/myid
```

> 拷贝zookeeper配置到所有其他节点

> 每个节点启动zkserver

```bash
zkServer.sh start
```

```text
jps 输出示例：
5089 QuorumPeerMain
5107 Jps
4468 SecondaryNameNode
4932 JobHistoryServer
4634 ResourceManager
4254 NameNode
```

> 验证 ZooKeeper 服务，三台节点必须是 1 个 leader 2 个 follower 的状态才算配置正确

```bash
zkServer.sh status 
```

## 16、配置hbase

> 本节为非 HA 环境下的 HBase 1.2.3 配置；HA 环境（HBase 1.2.0）见[大数据环境部署](bigdata_deploy.md)。HBase shell 常用命令见[HBase 数据模型与部署](hbase.md)。

```bash
cd hbase-1.2.3/conf
```

```bash
vim hbase-env.sh
```

```bash
export JAVA_HOME=/opt/jdk1.8.0_111
export HBASE_MANAGES_ZK=false
```

```bash
vim hbase-site.xml
```

```xml
<configuration>
  <property>
    <name>hbase.rootdir</name>
    <value>hdfs://hadoop1:9000/hbase</value>
  </property>
  <property>
    <name>hbase.cluster.distributed</name>
    <value>true</value>
  </property>
  <property>
    <name>hbase.zookeeper.quorum</name>
    <value>hadoop1,hadoop2,hadoop3</value>
  </property>
  <property>
    <name>hbase.zookeeper.property.dataDir</name>
    <value>/opt/zookeeper-3.4.9/data/</value>
  </property>
</configuration>
```

```bash
vim regionservers
```

```text
hadoop1
hadoop2
hadoop3
```

> 启动hbase

> 启动 HBase 时需要确保 hdfs 已经启动，使用命令 hdfs dfsadmin -report 查看以下 HDFS
> 集群是否正常，如果正常，在 master 节点上执行以下命令启动 HBase 集群:

```bash
start-hbase.sh 
```

```text
jps 输出示例：
5089 QuorumPeerMain
4468 SecondaryNameNode
4932 JobHistoryServer
5476 HRegionServer
5319 HMaster
5545 Jps
4634 ResourceManager
4254 NameNode
```

```text
http://hadoop1:16010
```
