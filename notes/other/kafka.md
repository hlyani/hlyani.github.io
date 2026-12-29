# Kafka 部署与消息收发

用同一个测试主题对照生产与消费。消费者组没有新消息时，比较各分区的当前位置和日志末尾偏移，再检查是否发生重平衡。原文保留了依赖 ZooKeeper 的旧版部署方式；Kafka 2.8+ 引入 KRaft，3.x 起逐步移除 ZooKeeper，`--zookeeper` 参数在新版中已不可用，请改用 `--bootstrap-server`。

> 下文 IP 均为示例地址（192.0.2.0/24 与 203.0.113.0/24 文档保留段），部署时替换为实际规划。

## 一、kafka介绍

**topic**：一个 topic 是对一组消息的归纳。对每个 topic，Kafka 对它的日志进行了分区。

**Producer**：将消息发布到它指定的 topic 中，并负责决定发布到哪个分区。通常简单地由负载均衡机制随机选择分区，但也可以通过特定的分区函数选择分区，使用更多的是第二种。

**Consumer**：消息消费通常有两种模式：队列模式（queuing）和发布-订阅模式（publish-subscribe）。队列模式中，consumers 可以同时从服务端读取消息，每个消息只被其中一个 consumer 读到；发布-订阅模式中消息被广播到所有的 consumer 中。Consumers 可以加入一个 consumer 组，共同消费一个 topic，topic 中的消息将被分发到组中的一个成员中。同一组中的 consumer 可以在不同的程序中，也可以在不同的机器上。如果所有的 consumer 都在一个组中，这就成为了传统的队列模式，在各 consumer 中实现负载均衡；如果所有的 consumer 都在不同的组中，这就成为了发布-订阅模式，所有的消息都被分发到所有的 consumer 中。更常见的是，每个 topic 都有若干数量的 consumer 组，每个组都是一个逻辑上的“订阅者”，为了容错和更好的稳定性，每个组由若干 consumer 组成。这其实就是一个发布-订阅模式，只不过订阅者是个组而不是单个 consumer。

**有序性**：相比传统的消息系统，Kafka 可以很好地保证有序性。传统的队列在服务器上保存有序的消息，如果多个 consumers 同时从这个服务器消费消息，服务器就会以消息存储的顺序向 consumer 分发消息。虽然服务器按顺序发布消息，但是消息是被异步地分发到各 consumer 上，所以当消息到达时可能已经失去了原来的顺序，这意味着并发消费将导致顺序错乱。为了避免故障，这样的消息系统通常使用“专用 consumer”的概念，其实就是只允许一个消费者消费消息，当然这就意味着失去了并发性。

在这方面 Kafka 做得更好，通过分区的概念，Kafka 可以在多个 consumer 组并发的情况下提供较好的有序性和负载均衡。每个分区只被组内的一个 consumer 消费，就可以顺序地消费这个分区的消息；因为有多个分区，依然可以在多个 consumer 组之间进行负载均衡。注意同一 consumer 组内的 consumer 数量不能多于分区的数量，也就是有多少分区就允许组内多少并发消费（consumer 组的数量本身不受此限制）。

Kafka 只能保证一个分区之内消息的有序性，在不同的分区之间是不可以的，这已经可以满足大部分应用的需求。如果需要 topic 中所有消息的有序性，那就只能让这个 topic 只有一个分区，组内也就只有一个 consumer 能消费它。

## 二、安装

### 1、拉取zookeeper、kafka、kafka-manager镜像

```bash
docker pull zookeeper
docker pull ches/kafka
docker pull sheepkiller/kafka-manager
```

### 2、使用docker启动相关容器

```bash
docker network create kafka-net
docker run -d --name zookeeper --network kafka-net -p 2181:2181 zookeeper
docker run -d --name kafka --network kafka-net --env ZOOKEEPER_IP=zookeeper -p 7203:7203 -p 9092:9092 ches/kafka

# 外网访问
docker run -d \
    --hostname localhost \
    --name kafka \
    --publish 9092:9092 --publish 7203:7203 \
    --env KAFKA_ADVERTISED_HOST_NAME=203.0.113.10 --env ZOOKEEPER_IP=203.0.113.10 --env KAFKA_ADVERTISED_PORT=50007 --env ZOOKEEPER_PORT=50008 \
    ches/kafka
```

### 3、使用docker swarm启动相关容器

`kafka.yaml`

```yaml
version: '3.5'

networks:
  kafka_net_218aacad-5a9d-4f70-86a4-309031c76ea8:
    driver: overlay
    name: kafka_net_218aacad-5a9d-4f70-86a4-309031c76ea8
services:
  my_kafka1:
    depends_on:
    - my_kafka_zk1
    - my_kafka_zk2
    - my_kafka_zk3
    environment:
      KAFKA_ADVERTISED_HOST_NAME: 192.0.2.10
      KAFKA_ADVERTISED_PORT: 20229
      KAFKA_BROKER_ID: 1
      KAFKA_ZOOKEEPER_CONNECT: my_kafka_zk1:2181,my_kafka_zk2:2181,my_kafka_zk3:2181
    healthcheck:
      interval: 5s
      retries: 30
      test:
      - CMD
      - nc
      - -z
      - my_kafka_zk1
      - '2181'
      timeout: 10s
    image: 192.0.2.12:5000/tmp/kafka:2.12-2.1.0
    labels:
    - com.tmp.kafka.role=kafka
    networks:
      kafka_net_218aacad-5a9d-4f70-86a4-309031c76ea8:
        aliases:
        - my_kafka1
    ports:
    - mode: ingress
      protocol: tcp
      published: 20229
      target: 9092
  my_kafka2:
    depends_on:
    - my_kafka_zk1
    - my_kafka_zk2
    - my_kafka_zk3
    environment:
      KAFKA_ADVERTISED_HOST_NAME: 192.0.2.10
      KAFKA_ADVERTISED_PORT: 20230
      KAFKA_BROKER_ID: 2
      KAFKA_ZOOKEEPER_CONNECT: my_kafka_zk1:2181,my_kafka_zk2:2181,my_kafka_zk3:2181
    healthcheck:
      interval: 5s
      retries: 30
      test:
      - CMD
      - nc
      - -z
      - my_kafka_zk1
      - '2181'
      timeout: 10s
    image: 192.0.2.12:5000/tmp/kafka:2.12-2.1.0
    labels:
    - com.tmp.kafka.role=kafka
    networks:
      kafka_net_218aacad-5a9d-4f70-86a4-309031c76ea8:
        aliases:
        - my_kafka2
    ports:
    - mode: ingress
      protocol: tcp
      published: 20230
      target: 9092
  my_kafka3:
    depends_on:
    - my_kafka_zk1
    - my_kafka_zk2
    - my_kafka_zk3
    environment:
      KAFKA_ADVERTISED_HOST_NAME: 192.0.2.10
      KAFKA_ADVERTISED_PORT: 20231
      KAFKA_BROKER_ID: 3
      KAFKA_ZOOKEEPER_CONNECT: my_kafka_zk1:2181,my_kafka_zk2:2181,my_kafka_zk3:2181
    healthcheck:
      interval: 5s
      retries: 30
      test:
      - CMD
      - nc
      - -z
      - my_kafka_zk1
      - '2181'
      timeout: 10s
    image: 192.0.2.12:5000/tmp/kafka:2.12-2.1.0
    labels:
    - com.tmp.kafka.role=kafka
    networks:
      kafka_net_218aacad-5a9d-4f70-86a4-309031c76ea8:
        aliases:
        - my_kafka3
    ports:
    - mode: ingress
      protocol: tcp
      published: 20231
      target: 9092
  my_kafka_kafka-manager:
    depends_on:
    - my_kafka_zk1
    - my_kafka_zk2
    - my_kafka_zk3
    environment:
      ZK_HOSTS: my_kafka_zk1:2181,my_kafka_zk2:2181,my_kafka_zk3:2181
    healthcheck:
      interval: 10s
      retries: 30
      test:
      - CMD-SHELL
      - curl 127.0.0.1:9000 | grep Active
      timeout: 15s
    image: 192.0.2.12:5000/tmp/kafka-manager:1.3.1.8
    labels:
    - com.tmp.kafka.role=kafka_manager
    networks:
      kafka_net_218aacad-5a9d-4f70-86a4-309031c76ea8:
        aliases:
        - my_kafka_kafka-manager
    ports:
    - mode: ingress
      protocol: tcp
      published: 20232
      target: 9000
  my_kafka_zk1:
    environment:
      ZOO_MY_ID: 1
      ZOO_SERVERS: server.1=my_kafka_zk1:2888:3888 server.2=my_kafka_zk2:2888:3888
        server.3=my_kafka_zk3:2888:3888
    hostname: my_kafka_zk1
    image: 192.0.2.12:5000/tmp/zookeeper:3.4.13
    labels:
    - com.tmp.kafka.role=zookeeper
    networks:
      kafka_net_218aacad-5a9d-4f70-86a4-309031c76ea8:
        aliases:
        - my_kafka_zk1
    ports:
    - mode: ingress
      protocol: tcp
      published: 20226
      target: 2181
  my_kafka_zk2:
    environment:
      ZOO_MY_ID: 2
      ZOO_SERVERS: server.1=my_kafka_zk1:2888:3888 server.2=my_kafka_zk2:2888:3888
        server.3=my_kafka_zk3:2888:3888
    hostname: my_kafka_zk2
    image: 192.0.2.12:5000/tmp/zookeeper:3.4.13
    labels:
    - com.tmp.kafka.role=zookeeper
    networks:
      kafka_net_218aacad-5a9d-4f70-86a4-309031c76ea8:
        aliases:
        - my_kafka_zk2
    ports:
    - mode: ingress
      protocol: tcp
      published: 20227
      target: 2181
  my_kafka_zk3:
    environment:
      ZOO_MY_ID: 3
      ZOO_SERVERS: server.1=my_kafka_zk1:2888:3888 server.2=my_kafka_zk2:2888:3888
        server.3=my_kafka_zk3:2888:3888
    hostname: my_kafka_zk3
    image: 192.0.2.12:5000/tmp/zookeeper:3.4.13
    labels:
    - com.tmp.kafka.role=zookeeper
    networks:
      kafka_net_218aacad-5a9d-4f70-86a4-309031c76ea8:
        aliases:
        - my_kafka_zk3
    ports:
    - mode: ingress
      protocol: tcp
      published: 20228
      target: 2181
```

```bash
docker stack deploy -c kafka.yaml my_kafka
```

### 4、使用

[下载kafka](https://kafka.apache.org/downloads)

```bash
yum -y install java-1.8.0-openjdk

# 旧版本已从镜像站移除，可从 Apache 归档下载
curl -O https://archive.apache.org/dist/kafka/2.3.0/kafka_2.12-2.3.0.tgz
tar -zxvf kafka_2.12-2.3.0.tgz
cd kafka_2.12-2.3.0/bin

./kafka-topics.sh --list --zookeeper 192.0.2.20:12181,192.0.2.20:22181,192.0.2.20:32181

./kafka-topics.sh --create --topic test --replication-factor 1 --partitions 1 --zookeeper 192.0.2.20:12181,192.0.2.20:22181,192.0.2.20:32181

./kafka-console-consumer.sh --topic test --from-beginning --bootstrap-server 192.0.2.20:19092,192.0.2.20:29092,192.0.2.20:39092

./kafka-console-producer.sh --topic test --broker-list 192.0.2.20:19092,192.0.2.20:29092,192.0.2.20:39092


# 查看topic
docker run --rm --network kafka-net ches/kafka kafka-topics.sh --list --zookeeper zookeeper:2181

# 查看topic详情
docker run --rm --network kafka-net ches/kafka kafka-topics.sh --describe --zookeeper zookeeper:2181 --topic test
```

### 5、更新env允许外网能访问

[docker service update 参考](https://docs.docker.com/engine/reference/commandline/service_update/)

```bash
docker service ls|grep kafka

docker service update --env-add KAFKA_ADVERTISED_HOST_NAME=203.0.113.19 --env-add ZOOKEEPER_IP=203.0.113.19 --env-add KAFKA_ADVERTISED_PORT=20029 --env-add ZOOKEEPER_PORT=20026  m4yxp38h3jrs
```

### 6、kafkacat

[github kafkacat](https://github.com/edenhill/kafkacat)（项目已更名为 [kcat](https://github.com/edenhill/kcat)，命令用法兼容）

```bash
# Publish
kafkacat -b 192.0.2.2:32000,192.0.2.2:32001 -P -t test

# Consume
kafkacat -b 192.0.2.2:32000,192.0.2.2:32001 -C -t test
```

### 7、helm kafka

```yaml
# 外部可访问
externalAccess:
  enabled: true
  service:
    type: NodePort
    port: 19092
    loadBalancerIPs: []
    loadBalancerSourceRanges: []
    nodePorts: [31117,31118,31119]
    domain: 203.0.113.205
# 持续存储
persistence:
  enabled: true
  storageClass: "ceph-rbd"
  accessModes:
    - ReadWriteOnce
  size: 8Gi
```