# Docker Swarm 集群管理

在管理节点用 `docker node ls` 确认可调度节点，再用 `docker service ps 服务名 --no-trunc` 查看任务失败原因。暂时离线的节点和准备永久移除的节点要分开处理。

## 一、docker swarm常用命令

>  docker swarm集群开放了三个端口：
>
> 2377端口， 用于集群管理通信
>
> 7946端口， 用于集群节点之间的通信
>
> 4789端口， 用于overlay网络流量

### 1、初始化swarm manager并制定网卡地址

```
docker swarm init --advertise-addr 192.168.10.10

Swarm initialized: current node (anvkkvtgrxloqwleiyjjsw2gh) is now a manager.

To add a worker to this swarm, run the following command:

    docker swarm join --token "${SWARM_TOKEN:?请设置入群令牌}" 192.168.110.82:2377

To add a manager to this swarm, run 'docker swarm join-token manager' and follow the instructions.
```

### 2、强制删除集群，如果是manager，需要添加 --force、

```
docker swarm leave --force
docker node rm node1 --force

# 在manager节点上执行
docker swarm update
```

#####3、查看swarm worker的连接令牌
```
docker swarm join-token worker
```

#####4、查看swarm manager的连接令牌
```
docker swarm join-token manager
```

#####5、使旧令牌无效并生成新令牌
```
docker swarm join-token --rotate

docker node inspect node1 --pretty
```

### 6、将节点升级为manager

```
docker node promote node1
```

#####7、将节点降级为worker
```
docker node demote node1
```

### 8、查看服务列表

```
docker service ls
```

### 9、查看服务的具体信息

docker service ps nginx

### 10、创建一个指定name、version、run cmd的服务

```
docker service create --name helloworld alping:3.6 ping docker.com
```

### 11、创建一个指定name、port、replicas的服务

```
docker service create --name my_web --replicas 3 -p 80:80 nginx
```

### 12、为指定的服务更新一个端口

```
docker service update --publish-add 80:80 my_web
```

### 13、为指定的服务删除一个端口

```
docker service update --publish-rm 80:80 my_web
```

### 14、将redis:3.0.6更新至redis:3.0.7

```
docker service update --image redis:3.0.7 redis
```

### 15、配置运行环境，指定工作目录及环境变量

```
docker service create --name helloworld --env MYVAR=myvalue --workdir /tmp --user my_user alping ping docker.com
```

### 16、更新helloworld服务的运行命令

```
docker service update --args "ping www.baidu.com" helloworld
```

### 17、创建一个overlay网络

```
docker network create --driver overlay my_network
docker network create --driver overlay --subnet 10.10.10.0/24 --gateway 10.10.10.1 my-network

docker service create --name test --replicas 3 --network my-network redis

docker service update --network-rm my-network test

docker service update --network-add my_network test
```

### 18、创建群组并配置cpu和内存

```
docker service create --name my_nginx --reserve-cpu 2 --reserve-memory 512m --replicas 3 nginx

docker service update --reserve-cpu 1 --reserve-memory 256m my_nginx
```

### 19、更新配置

```
docker config ls
docker config inspect mysql
docker config rm mysql
docker service update --config-add mysql mysql
docker service update --config-rm mysql mysql

docker config create homepage index.html
docker service create --name nginx --publish 80:80 --replicas 3 --config src=homepage,target=/usr/share/nginx/html/index.html nginx 
```

### 20、使用编排文件

将 [Kafka 集群编排示例](../other/kafka.md) 中的配置保存为 `kafka.yaml`，检查网络、存储和端口后执行下列命令。

```
docker stack deploy -c kafka.yaml my_kafka
```

## 二、docker swarm 网络相关

[swarm 网络](docker_net.md)
