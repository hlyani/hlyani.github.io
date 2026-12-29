# MQTT 服务与消息订阅

在独立测试主题先启动订阅端，再发送带时间戳的消息。若刚订阅就收到旧值，先核对保留消息标志。多客户端同时连接时要为每个连接分配独立的 Client ID。

> 本文以 EMQ X 2.3（emqttd）旧版为例，镜像与下载地址多为历史地址；新版 EMQ X 的配置项和端口已有变化，以 [EMQ X 官方文档](https://www.emqx.io/docs/zh/latest/) 为准。下文 IP 均为示例地址（192.0.2.0/24 文档保留段），部署时替换为实际规划。

## 一、MQTT 安装

### 1、下载

```bash
wget https://emqx.io/static/brokers/emqttd-docker-v2.3.11.zip --no-check-certificate

unzip emqttd-docker-v2.3.11.zip
docker load -i emqttd-docker-v2.3.11
```

其他来源（历史地址）：

- [emqx/emqx-docker](https://github.com/emqx/emqx-docker)：`docker pull devicexx/emqttd`
- 旧下载页 <http://emqtt.com/downloads>（已失效）

### 2、启动mqtt

#### 1) 直接容器启动

```bash
docker run -tid --name emqtt -p 1883:1883 -p 8083:8083 -p 8883:8883 -p 8084:8084 -p 18083:18083 emqttd-docker-v2.3.11

docker run --rm -ti --name emq -p 18083:18083 -p 1883:1883 -p 4369:4369 -p 6000-6100:6000-6100 \
    -e EMQ_NAME="emq1" \
    -e EMQ_HOST="172.17.0.3" \
    -e EMQ_LISTENER__TCP__EXTERNAL=1883 \
    -e EMQ_JOIN_CLUSTER="emq@172.17.0.2" \
    emq
```

#### 2) docker swarm 启动

`docker-compose.yaml`

```yaml
version: '3.5'

configs:
  haproxy_config:
    file: ./haproxy.cfg
networks:
  emq_net_a0087c90-78ac-420a-86cd-b5f1a1720625:
    driver: overlay
    name: emq_net_a0087c90-78ac-420a-86cd-b5f1a1720625
services:
  haproxy:
    configs:
    - source: haproxy_config
      target: /usr/local/etc/haproxy/haproxy.cfg
    depends_on:
    - my_mqtt1
    - my_mqtt2
    - my_mqtt3
    environment:
      MQTT_ADDRS: my_mqtt1.emq.tt my_mqtt2.emq.tt my_mqtt3.emq.tt
    hostname: haproxy
    image: 192.0.2.12:5000/tmp/haproxy:1.9
    labels:
    - com.tmp.mqtt.role=haproxy
    networks:
      emq_net_a0087c90-78ac-420a-86cd-b5f1a1720625:
        aliases:
        - haproxy
    ports:
    - mode: ingress
      protocol: tcp
      published: 20201
      target: 1883
    - mode: ingress
      protocol: tcp
      published: 20202
      target: 18083
  my_mqtt1:
    environment:
      EMQ_HOST: my_mqtt1.emq.tt
      EMQ_LISTENER__TCP__EXTERNAL: 1883
      EMQ_NAME: emq
    healthcheck:
      interval: 5s
      retries: 30
      test:
      - CMD
      - nc
      - -z
      - localhost
      - '1883'
      timeout: 10s
    image: 192.0.2.12:5000/tmp/emqttd:2.3.11
    networks:
      emq_net_a0087c90-78ac-420a-86cd-b5f1a1720625:
        aliases:
        - my_mqtt1.emq.tt
  my_mqtt2:
    depends_on:
    - my_mqtt1
    environment:
      EMQ_HOST: my_mqtt2.emq.tt
      EMQ_JOIN_CLUSTER: emq@my_mqtt1.emq.tt
      EMQ_LISTENER__TCP__EXTERNAL: 1883
      EMQ_NAME: emq
    healthcheck:
      interval: 5s
      retries: 30
      test:
      - CMD
      - nc
      - -z
      - localhost
      - '1883'
      timeout: 10s
    image: 192.0.2.12:5000/tmp/emqttd:2.3.11
    networks:
      emq_net_a0087c90-78ac-420a-86cd-b5f1a1720625:
        aliases:
        - my_mqtt2.emq.tt
  my_mqtt3:
    depends_on:
    - my_mqtt1
    environment:
      EMQ_HOST: my_mqtt3.emq.tt
      EMQ_JOIN_CLUSTER: emq@my_mqtt1.emq.tt
      EMQ_LISTENER__TCP__EXTERNAL: 1883
      EMQ_NAME: emq
    healthcheck:
      interval: 5s
      retries: 30
      test:
      - CMD
      - nc
      - -z
      - localhost
      - '1883'
      timeout: 10s
    image: 192.0.2.12:5000/tmp/emqttd:2.3.11
    networks:
      emq_net_a0087c90-78ac-420a-86cd-b5f1a1720625:
        aliases:
        - my_mqtt3.emq.tt
```

启动：

```bash
docker stack deploy -c docker-compose.yaml mqtt

docker config create site-v2.conf site.conf

docker service create --name emqtt -p 1883:1883 -p 8083:8083 -p 8883:8883 -p 8084:8084 -p 8080:8080 -p 18083:18083 --config src=emq.conf,target=/opt/emqttd/etc/emq.conf emq

docker service update --config-rm emq.conf --config-add source=emq1,target=/opt/emqttd/etc/emq.conf emqtt

docker service update \
  --config-rm 405a57ac-616f-448d-b103-7cfc3a8734e0_haproxy_config \
  --config-add source=haproxy,target=/usr/local/etc/haproxy/haproxy.cfg \
  7kwtrjr320s6

docker network create \
  --driver overlay \
  --ingress \
  --subnet=10.10.10.0/24 \
  --opt com.docker.network.driver.mtu=1500 \
  myingress

docker run -tid --name emqtt_test -p 31883:1883 -p 38083:18083 --network u8idzog4wrw6 emqttd-docker-v2.3.11
```

### 3、haproxy配置

```text
global
  daemon
  log 127.0.0.1 local0 info
  stats socket /usr/local/etc/haproxy/haproxy.sock
  maxconn 2000000

defaults
  log global
  mode http
  option redispatch
  option httplog
  option forwardfor
  retries 10
  timeout http-request 10s
  timeout connect 10h
  timeout client 10h
  timeout server 10h
  maxconn 2000000

listen dashboard
  bind *:18083
  balance source
  http-request del-header X-Forwarded-Proto if { ssl_fc }
  server mqtt1.emq.tt mqtt1.emq.tt:18083 check inter 10000 fall 2 rise 5 weight 1
  server mqtt2.emq.tt mqtt2.emq.tt:18083 check inter 10000 fall 2 rise 5 weight 1
  server mqtt3.emq.tt mqtt3.emq.tt:18083 check inter 10000 fall 2 rise 5 weight 1

listen mqtt
  bind *:1883
  mode tcp
  option tcplog
  balance source
  server mqtt1.emq.tt mqtt1.emq.tt:1883 check inter 10000 fall 2 rise 5 weight 1
  server mqtt2.emq.tt mqtt2.emq.tt:1883 check inter 10000 fall 2 rise 5 weight 1
  server mqtt3.emq.tt mqtt3.emq.tt:1883 check inter 10000 fall 2 rise 5 weight 1
```

> MQTT 是长连接，connect/client/server 超时设为 10h 是有意为之。1883 段为 TCP 模式，原记录中的 `http-request del-header` 在 TCP 模式下无效，已删除；该 listen 段原名 api，改为更贴切的 mqtt。

### 4、mqtt端口相关

| 端口  | 用途                        |
| ----- | --------------------------- |
| 1883  | MQTT 协议端口               |
| 8883  | MQTT/SSL 端口               |
| 8083  | MQTT/WebSocket 端口         |
| 8084  | MQTT/WebSocket/SSL 端口     |
| 8080  | HTTP Management API 端口    |
| 18083 | Dashboard 管理控制台端口    |

### 5、常用命令

```bash
# 查看状态
docker exec -itu0 emqtt1 ./bin/emqttd_ctl status
# 加入集群
docker run -itd --name emqtt2 --link emqtt1 devicexx/emqttd
# 离开集群
docker exec -itu0 emqtt2  ./bin/emqttd_ctl cluster leave
# emqttd1 节点下删除 emqttd2:
docker exec -itu0 emqtt1 ./bin/emqttd_ctl cluster remove emqttd2@127.0.0.1
# 修改 Dashboard 管理员密码（NEW_PASSWORD 替换为新密码）
docker exec -itu0 emqtt1 ./bin/emqttd_ctl admins passwd admin NEW_PASSWORD
```

使用文档（历史地址）：<http://emqtt.com/docs/v2/getstarted.html>

### 6、编译mqtt镜像

```bash
git clone -b v2.3.11 https://github.com/emqtt/emq_docker.git
cd emq_docker
docker build -t emq:latest .
```

### 7、服务器优化

```bash
cat << EOF >> /etc/sysctl.conf
fs.file-max=2097152
fs.nr_open=2097152
net.core.somaxconn=32768
net.ipv4.tcp_max_syn_backlog=16384
net.core.netdev_max_backlog=16384
net.ipv4.ip_local_port_range=1000 65535
net.core.rmem_default=262144
net.core.wmem_default=262144
net.core.rmem_max=16777216
net.core.wmem_max=16777216
net.core.optmem_max=16777216
net.ipv4.tcp_rmem=1024 4096 16777216
net.ipv4.tcp_wmem=1024 4096 16777216
net.nf_conntrack_max=1000000
net.netfilter.nf_conntrack_max=1000000
net.netfilter.nf_conntrack_tcp_timeout_time_wait=30
net.ipv4.tcp_max_tw_buckets=1048576
net.ipv4.tcp_fin_timeout = 15
EOF

cat << EOF >>/etc/security/limits.conf
*      soft   nofile      1048576
*      hard   nofile      1048576
EOF

echo DefaultLimitNOFILE=1048576 >>/etc/systemd/system.conf
echo 5097152 > /proc/sys/fs/nr_open

sysctl -w kernel.msgmnb=65536
sysctl -w kernel.msgmax=65536
sysctl -w kernel.shmmax=68719476736
sysctl -w kernel.shmall=4294967296
sysctl -w net.ipv4.tcp_fin_timeout=30
sysctl -w fs.nr_open=5097152
sysctl -w fs.file-max=5097152
# tcp_tw_recycle 在 Linux 4.12+ 已移除，且 NAT 环境下会导致连接失败，不要开启
# sysctl -w net.ipv4.tcp_tw_recycle=1
sysctl -w net.ipv4.tcp_tw_reuse=1
sysctl -w net.core.rmem_default=524288
sysctl -w net.core.wmem_default=524288
sysctl -w net.core.rmem_max=67108864
sysctl -w net.core.wmem_max=67108864
sysctl -w net.core.optmem_max=67108864
sysctl -w net.ipv4.tcp_rmem='4096 87380 16777216'
sysctl -w net.ipv4.tcp_wmem='4096 65536 16777216'
sysctl -w net.ipv4.ip_local_port_range='1024 65535'
sysctl -w net.core.somaxconn=32768
sysctl -w net.ipv4.tcp_max_syn_backlog=16384
sysctl -w net.core.netdev_max_backlog=16384
sysctl -w net.nf_conntrack_max=1000000
sysctl -w net.netfilter.nf_conntrack_max=1000000
sysctl -w net.netfilter.nf_conntrack_tcp_timeout_time_wait=30
sysctl -w net.ipv4.tcp_fin_timeout=15

ulimit -n 200000
```

## 二、MQTT使用与测试

### 1、使用

安装 mosquitto 客户端（KubeEdge 场景下的安装见 [KubeEdge](../docker/kubeedge.md)）：

```bash
yum install -y mosquitto
systemctl start mosquitto
```

```bash
# emqttd1节点上订阅x
mosquitto_sub -t x -q 1 -p 1883

# emqttd2节点上向x发布消息
mosquitto_pub -t x -q 1 -p 1883 -m hello
```

### 2、测试

压测工具：[emqtt/emqtt_benchmark](https://github.com/emqtt/emqtt_benchmark)

```bash
netstat -nat|grep -i "1883"|wc -l
```

1) 安装依赖并编译 Erlang/OTP 与 rebar3：

```bash
yum -y install gcc gcc-c++ glibc-devel make ncurses-devel openssl-devel autoconf java-1.8.0-openjdk-devel git
git clone https://github.com/erlang/otp.git
cd otp
./otp_build autoconf
./configure
make
make install

git clone https://github.com/erlang/rebar3.git
cd rebar3
./bootstrap
cp rebar3 /usr/local/bin

git clone https://github.com/emqtt/emqtt_benchmark.git
make
```

2) 使用：

```bash
./emqtt_bench_pub -t bench/%i -h 192.0.2.204 -p 20155 -c 2300
./emqtt_bench_sub -t bench/%i -h 192.0.2.204 -p 20155 -c 2000
```

3) 参数解释：

```text
-h, --host       mqtt server hostname or IP address [default: localhost]  //服务器ip地址
-p, --port       mqtt server port number [default: 1883]                  //服务器端口号
-c, --count      max count of clients [default: 200]                      //最大连接客户端数量，默认200
-i, --interval   interval of connecting to the broker [default: 10]       //客户端连接间隔时间，默认10毫秒
-t, --topic      topic subscribe, support %u, %c, %i variables            //订阅的主题，%i=自增长序号
-q, --qos        subscribe qos [default: 0]                               //消息服务qos等级
                 //0=最多一次 服务器与客户端交互1次
                 //1=至少一次 服务器与客户端交互2次
                 //2=仅有一次 服务器与客户端交互4次
-u, --username   username for connecting to server                        //客户端用户名
-P, --password   <password>                                                 //用户端密码
-k, --keepalive  keep alive in seconds [default: 300]                     //维持客户端活跃的时间，默认300秒
-C, --clean      clean session [default: true]                            //客户端断开后是否清除session，默认true
--ifaddr         local ipaddress or interface address                     //本地ip或接口地址
```