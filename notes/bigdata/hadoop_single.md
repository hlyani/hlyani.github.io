# Hadoop 单机伪分布式部署

> 示例基于 Hadoop 2.7.3 + JDK 8。Hadoop 3.x 中 NameNode/SecondaryNameNode 的默认 HTTP 端口改为 9870/9868（2.x 为 50070/50090），`slaves` 文件也更名为 `workers`。

## 1、安装软件（如果没有）

```bash
apt update
apt -y install vim openssh-server
```

## 2、免密

> 修改ssh配置文件

```bash
vim /etc/ssh/sshd_config
```

```text
...
PasswordAuthentication yes
....
PermitRootLogin yes
...
```

> 重启ssh服务

```bash
service ssh restart
```

> 生成秘钥对（根据提示回车）

```bash
ssh-keygen
```

> 将公钥拷贝到免密节点

```bash
ssh-copy-id hadoop1
```

> 验证（ssh连接如果没提示输入密码，则免密成功）

```bash
ssh hadoop1
```

## 3、解压相关包

```bash
cd /opt
tar -zxvf jdk1.8.0_111.tar.gz
tar -zxvf hadoop-2.7.3.tar.gz
```

## 4、修改环境变量

```bash
vim ~/.bashrc
```

```bash
export JAVA_HOME=/opt/jdk1.8.0_111
export HADOOP_HOME=/opt/hadoop-2.7.3
export PATH=$PATH:$JAVA_HOME/bin:$HADOOP_HOME/bin:$HADOOP_HOME/sbin
```

> 使添加环境变量生效（写入的是 ~/.bashrc，就 source 同一文件）

```bash
source ~/.bashrc
```

## 5、验证

```bash
jps
java -version
hadoop version
```

## 6、单机版hadoop测试

```bash
mkdir input
hadoop jar /opt/hadoop-2.7.3/share/hadoop/mapreduce/hadoop-mapreduce-examples-2.7.3.jar grep input output 'dfs[a-z.]+'
cat output/*

# 输出目录不能已存在，再跑一次要换一个输出目录
hadoop jar /opt/hadoop-2.7.3/share/hadoop/mapreduce/hadoop-mapreduce-examples-2.7.3.jar grep input output2 'hello'
cat output2/*
```

## 7、编辑hosts、hostname

```bash
vim /etc/hosts
```

```text
<hadoop1 的 IP> hadoop1
```

```bash
vim /etc/hostname   # 内容写 hp
hostnamectl set-hostname hp   # 或 reboot 生效
```

## 8、配置hadoop

```bash
cd /opt/hadoop-2.7.3/etc/hadoop
```

```bash
vim hadoop-env.sh
```

```bash
export JAVA_HOME=/opt/jdk1.8.0_111
```

> 将 slave 的主机名写入到该文件(这里是单节点伪分布式所以只需要加入本机host)

```bash
vim slaves
```

```text
hadoop1
```

配置 `core-site.xml` 与 `hdfs-site.xml` 时，使用[集群搭建](hadoop_cluster.md#7编辑core-sitexml)第 7、8 节中的 XML。单机的 `hadoop1` 要能解析到本机，`dfs.replication` 设为 `1`。数据目录使用持久路径，避免临时目录被系统清理。

在同一套环境中读取实际生效的配置，期望分别为 `hdfs://hadoop1:9000` 和 `1`。

```bash
hdfs getconf -confKey fs.defaultFS
hdfs getconf -confKey dfs.replication
```

## 9、启动hadoop

> 格式化只用于首次初始化空的 NameNode 数据目录。已有集群重启或出现启动错误时，跳过格式化，先检查元数据目录和日志。

```bash
hdfs namenode -format
```

> 完成 Hadoop 格式化后，在namenode节点上启动Hadoop各个服务,使用jps命令验证相关服务是否运行起来。

```bash
start-dfs.sh
```

```bash
jps
```

```text
58993 NameNode
59601 Jps
59459 SecondaryNameNode
59304 DataNode
```

> 另外还需要在 Master 节点上通过命令 hdfs dfsadmin -report
> 查看 DataNode 是否正常启动，如果 Live datanode 不为 0，则说明集群启动成功，

```bash
hdfs dfsadmin -report
```

* NameNode结点 http://hadoop1:50070
* SecondaryNameNode http://hadoop1:50090

## 10、运行hadoop伪分布式实例

> 单机模式，以grep例子读取的是本地数据，伪分布式读取的则是HDFS上的数据，要使用HDFS，首先要在HDFS中创建用户目录

```bash
hdfs dfs -mkdir -p /user/hadoop
hdfs dfs -mkdir input
```

> 传输文件到input目录

```bash
hdfs dfs -put /opt/hadoop-2.7.3/etc/hadoop/*.xml /input
```

> 查看

```bash
hdfs dfs -ls /input
```

```bash
hadoop jar /opt/hadoop-2.7.3/share/hadoop/mapreduce/hadoop-mapreduce-examples-2.7.3.jar grep /input output 'dfs[a-z.]+'
hdfs dfs -cat output/*
```

> 取回本地

```bash
hdfs dfs -get output/*
```

> 在运行 MapReduce 前，不能有output目录，如果已经存在，则会报错误 "output already exists"，要先删除output目录

```bash
hdfs dfs -rm -r output
```

> 关闭hadoop：

```bash
sbin/stop-dfs.sh
```

## 11、配置 YARN（伪分布式可选）

伪分布式不启动 YARN 也可以，一般不会影响程序执行。

```bash
cp mapred-site.xml.template mapred-site.xml
```

```bash
vim mapred-site.xml
```

```xml
<configuration>
  <property>
    <name>mapreduce.framework.name</name>
    <value>yarn</value>
  </property>
  <!--
  <property>
    <name>mapreduce.jobhistory.address</name>
    <value>hp:10020</value>
  </property>
  <property>
    <name>mapreduce.jobhistory.webapp.address</name>
    <value>hp:19888</value>
  </property>
  -->
</configuration>
```

```bash
vim yarn-site.xml
```

```xml
<configuration>
<!--
  <property>
    <name>yarn.resourcemanager.hostname</name>
    <value>hp</value>
  </property>
  -->
  <property>
    <name>yarn.nodemanager.aux-services</name>
    <value>mapreduce_shuffle</value>
  </property>
</configuration>
```

## 12、拷贝配置到其他节点（集群才需要）

伪分布式跳过此步。多节点部署见[集群搭建](hadoop_cluster.md)。

## 13、开启yarn

```bash
start-yarn.sh
```

```bash
jps
```

```text
58993 NameNode
59649 ResourceManager
59459 SecondaryNameNode
60070 Jps
59767 NodeManager
59304 DataNode
```

> 启动yarn有个好处是可以通过web界面查看任务运行情况
> http://hadoop1:8088/cluster

> YARN 主要是为集群提供更好的资源管理与任务调度，然而这在单机上体现不出价值，反而会使程序跑得稍慢些。因此在单机上是否开启 YARN 就看实际情况了。
> • 不启动 YARN 需重命名 mapred-site.xml
> • 如果不想启动 YARN，务必把配置文件 mapred-site.xml 重命名，改成 mapred-site.xml.template，需要用时改回来就行。否则在该配置文件存在，而未开启 YARN 的情况下，运行程序会提示 “Retrying connect to server: 0.0.0.0/0.0.0.0:8032” 的错误，这也是为何该配置文件初始文件名为 mapred-site.xml.template。

> 关闭yarn：

```bash
stop-yarn.sh
```

> 通过命令 jps 可以查看各个节点所启动的进程。正确的话，在 Master 节点上可以看到
> NameNode,ResourceManager,SecondaryNameNode,JobHistoryServer 进程。
> 在 Slave 节点可以看到 DataNode 和 NodeManager 进程。

## 14、开启历史服务器，才能在web中查看任务运行情况

```bash
mr-jobhistory-daemon.sh start historyserver
```

```bash
jps
```

```text
58993 NameNode
59649 ResourceManager
60147 Jps
59459 SecondaryNameNode
59767 NodeManager
59304 DataNode
60108 JobHistoryServer
```

## 15、验证hadoop

> 另外还需要在Master节点(hadoop1)上通过命令

```bash
hdfs dfsadmin -report
```

> 查看DataNode是否正常启动，如果Live datanode不为0，则说明集群启动成功

* HDFS管理界面(NameNode结点) http://hadoop1:50070
* SecondaryNameNode http://hadoop1:50090
* ResourceManager管理界面（yarn） http://hadoop1:8088
* YARN 任务列表 http://hadoop1:8088/cluster

> Hadoop 3.x 中以上 HDFS 端口默认改为 9870/9868，YARN 端口不变。

## 16、系统正常启动，跑个程序试试

[hdfs 常用命令](http://hadoop.apache.org/docs/r1.0.4/cn/hdfs_shell.html)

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

> Hadoop配置文件说明
> Hadoop 的运行方式是由配置文件决定的（运行 Hadoop 时会读取配置文件），因此如果需要从伪分布式模式切换回非分布式模式，需要删除 core-site.xml 中的配置项。

> 此外，伪分布式虽然只需要配置 fs.defaultFS 和 dfs.replication 就可以运行（官方教程如此），不过若没有配置 hadoop.tmp.dir 参数，则默认使用的临时目录为 /tmp/hadoop-${user.name}，而这个目录在重启时有可能被系统清理掉，导致必须重新执行 format 才行。所以我们进行了设置，同时也指定 dfs.namenode.name.dir 和 dfs.datanode.data.dir，否则在接下来的步骤中可能会出错。

## 17、用 Python 验证 Streaming

[电影筛选与词频统计](mapreduce.md) 包含两个完整脚本、输入和预期输出。先在本机核对词频，再使用下一节的 HDFS 目录提交任务。

## 18、实例

```bash
#查看帮助命令
hdfs dfs -help
```

```bash
#创建一个数据导入文件夹
hdfs dfs -mkdir -p /data/input
```

```bash
#在本地创建两个文本，并加入有规律内容
echo "hello world">test1.txt
echo "hello hadoop">test2.txt
```

```bash
#将文件上传至hdfs上
hdfs dfs -put ./*.txt /data/input
```

```bash
#查看hdfs上的文件
hdfs dfs -ls /data/input/
```

```bash
#运行wordcount（grep）方法进行计算
hadoop jar /opt/hadoop-2.7.3/share/hadoop/mapreduce/hadoop-mapreduce-examples-2.7.3.jar wordcount /data/input/ output

#hadoop jar /opt/hadoop-2.7.3/share/hadoop/mapreduce/hadoop-mapreduce-examples-2.7.3.jar grep /data/input/ output 'hello'
```

```bash
#查看运行结果
hdfs dfs -cat output/*
```

```bash
#将结果取回本地
hdfs dfs -get output ./output
```

```bash
#删除hdfs上的文件或文件夹
hdfs dfs -rm -r output
```