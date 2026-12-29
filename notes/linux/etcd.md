# etcd 集群搭建与管理

用相同的端点和证书参数对照 `etcdctl endpoint status --cluster -w table` 与 `etcdctl member list -w table`，检查成员、Leader 和 Raft 进度。变更成员前确认多数派可用，并验证快照能恢复。

示例镜像 `quay.io/coreos/etcd` 未固定版本标签，复现时请固定版本；v2 API 在 etcd 3.5 中已弃用、3.6 起移除，下文 v2 命令仅适用于旧版本。

## 一、搭建

### 1、创建单独的网络

```bash
docker network create etcd --subnet 172.19.0.0/16
```

### 2、运行 etcd0

```bash
docker run -d --name etcd0 --network etcd --ip 172.19.1.10 quay.io/coreos/etcd etcd \
-name etcd0 \
-advertise-client-urls http://172.19.1.10:2379,http://172.19.1.10:4001 \
-listen-client-urls http://0.0.0.0:2379,http://0.0.0.0:4001 \
-initial-advertise-peer-urls http://172.19.1.10:2380 \
-listen-peer-urls http://0.0.0.0:2380 \
-initial-cluster-token etcd-cluster-1 \
-initial-cluster etcd0=http://172.19.1.10:2380,etcd1=http://172.19.1.11:2380,etcd2=http://172.19.1.12:2380 \
-initial-cluster-state new
```

### 3、运行 etcd1

```bash
docker run -d --name etcd1 --network etcd --ip 172.19.1.11 quay.io/coreos/etcd etcd \
-name etcd1 \
-advertise-client-urls http://172.19.1.11:2379,http://172.19.1.11:4001 \
-listen-client-urls http://0.0.0.0:2379,http://0.0.0.0:4001 \
-initial-advertise-peer-urls http://172.19.1.11:2380 \
-listen-peer-urls http://0.0.0.0:2380 \
-initial-cluster-token etcd-cluster-1 \
-initial-cluster etcd0=http://172.19.1.10:2380,etcd1=http://172.19.1.11:2380,etcd2=http://172.19.1.12:2380 \
-initial-cluster-state new
```

### 4、运行 etcd2

```bash
docker run -d --name etcd2 --network etcd --ip 172.19.1.12 quay.io/coreos/etcd etcd \
-name etcd2 \
-advertise-client-urls http://172.19.1.12:2379,http://172.19.1.12:4001 \
-listen-client-urls http://0.0.0.0:2379,http://0.0.0.0:4001 \
-initial-advertise-peer-urls http://172.19.1.12:2380 \
-listen-peer-urls http://0.0.0.0:2380 \
-initial-cluster-token etcd-cluster-1 \
-initial-cluster etcd0=http://172.19.1.10:2380,etcd1=http://172.19.1.11:2380,etcd2=http://172.19.1.12:2380 \
-initial-cluster-state new
```

## 二、使用

### 1、进入容器

```bash
docker run -it --name client --network etcd quay.io/coreos/etcd sh
```

### 2、v2 API 读写（旧版本）

```bash
ETCDCTL_API=2 etcdctl --endpoints http://172.19.1.10:2379,http://172.19.1.11:2379,http://172.19.1.12:2379 set /foo bar
ETCDCTL_API=2 etcdctl --endpoints http://172.19.1.10:2379,http://172.19.1.11:2379,http://172.19.1.12:2379 get /foo
```

### 3、v3 API 读写

```bash
ETCDCTL_API=3 etcdctl --endpoints http://172.19.1.10:2379,http://172.19.1.11:2379,http://172.19.1.12:2379 put foo bar
ETCDCTL_API=3 etcdctl --endpoints http://172.19.1.10:2379,http://172.19.1.11:2379,http://172.19.1.12:2379 get foo
```

### 4、查看状态

```bash
etcdctl --endpoints http://172.19.1.10:2379 endpoint status
etcdctl --endpoints http://172.19.1.10:2379 endpoint status -w table
etcdctl --endpoints http://172.19.1.10:2379 endpoint health
etcdctl --endpoints http://172.19.1.10:2379 endpoint health -w table
etcdctl --endpoints http://172.19.1.10:2379 member list -w table
```