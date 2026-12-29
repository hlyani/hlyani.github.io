# HAProxy 配置检查与调试

修改配置后先检查语法。服务仍不可用时，区分前端是否监听、后端健康检查是否通过、请求是否命中预期的 ACL。若由 systemd 管理，避免同时手工启动第二个进程。

## 1、检查配置文件语法

```bash
haproxy -c -f /etc/haproxy/haproxy.cfg
```

## 2、以 daemon 模式启动，或以 systemd 管理的方式启动

```bash
haproxy -D -f /etc/haproxy/haproxy.cfg [-p /var/run/haproxy.pid]
haproxy -Ws -f /etc/haproxy/haproxy.cfg [-p /var/run/haproxy.pid]
```

`-D` 为后台 daemon 模式；`-Ws` 为 master-worker 加 systemd 通知模式（强制前台，配合 `Type=notify`）。旧版本的 `-Ds`（systemd 模式）在新版中已由 `-Ws` 取代。

## 3、启动调试功能，将显示所有连接和处理信息在屏幕

```bash
haproxy -d -f /etc/haproxy/haproxy.cfg
```

## 4、restart，需要使用 st 选项指定 pid 列表

`-st` 让旧进程立即终止（断开活动会话），必须放在命令最后：

```bash
haproxy -f /etc/haproxy/haproxy.cfg -p /var/run/haproxy.pid -st $(cat /var/run/haproxy.pid)
```

## 5、graceful restart，即 reload。需要使用 sf 选项指定 pid 列表

`-sf` 让旧进程处理完现有会话后退出，必须放在命令最后：

```bash
haproxy -f /etc/haproxy/haproxy.cfg -p /var/run/haproxy.pid -sf $(cat /var/run/haproxy.pid)
```

## 6、显示 haproxy 编译和启动信息

```bash
haproxy -vv
```

## 7、配置实例

```bash
yum install haproxy -y

# 然后启动Haproxy
haproxy -f /etc/haproxy/haproxy.cfg

# 停止Haproxy
killall haproxy
```

`vim /etc/haproxy/haproxy.cfg`（后端地址为占位符）：

```text
global
  chroot /var/lib/haproxy
  user haproxy
  group haproxy
  daemon
  log 127.0.0.1 local0 info
  maxconn 4000
  stats socket /var/lib/haproxy/haproxy.sock

defaults
  log global
  mode http
  option redispatch
  option httplog
  #option forwardfor
  retries 3
  timeout http-request 10s
  timeout queue 1m
  timeout connect 10s
  timeout client 1m
  timeout server 1m
  timeout check 10s

frontend stratos
  bind *:1234
  mode tcp
  option tcplog
  default_backend stratos_backend

frontend openstack
  bind *:80
  default_backend openstack_backend

backend stratos_backend
  mode tcp
  stick-table type ip size 200k expire 30m
  stick on src
  option ssl-hello-chk
  server stratos <stratos-ip>:1234

backend openstack_backend
  http-request del-header X-Forwarded-Proto if { ssl_fc }
  http-request set-header X-Forwarded-Proto https if { ssl_fc }
  server kolla <openstack-ip>:80 check inter 2000 rise 2 fall 5
```

> `option tcplog` 只能用于 defaults/frontend/listen，不能写在 backend 中（原例已移除）。`ssl_fc` 等 TLS 相关 ACL 只在 bind 启用 ssl 时才有意义。