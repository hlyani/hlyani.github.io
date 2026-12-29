# frp 服务端与客户端配置

先核对服务端和客户端的版本及配置格式。对外开放前列出实际需要的端口、允许来源和访问期限，避免把管理面板或内部服务直接暴露到公网。

> frp 自 v0.52.0 起改用 TOML 配置（驼峰键名），旧的 INI 格式（`[common]`、下划线键名）已弃用。`snowdreamtech/frps:latest` 等新版镜像按 TOML 读取 `/etc/frp/frps.toml`。文中 `xxx` 为占位符，替换为实际地址和口令。

## 1、容器镜像

```bash
docker pull docker.io/snowdreamtech/frps:latest
```

## 2、服务端

```bash
cat > ./frps.toml << EOF
bindPort = 7000
kcpBindPort = 7001
auth.token = "xxx"
webServer.user = "admin"
webServer.password = "xxx"
webServer.port = 7500
transport.heartbeatTimeout = 90
transport.maxPoolCount = 50
EOF
```

```bash
docker run --restart=always --network host -d -v $PWD/frps.toml:/etc/frp/frps.toml --name frps snowdreamtech/frps
```

## 3、客户端

```bash
cat > ./frpc.toml << EOF
serverAddr = "xxx.xxx.xxx.xxx"
serverPort = 7000
auth.token = "xxx"

[[proxies]]
name = "ssh"
type = "tcp"
localIP = "127.0.0.1"
localPort = 22
remotePort = 22

[[proxies]]
name = "nas"
type = "tcp"
localIP = "127.0.0.1"
localPort = 5000
remotePort = 5000

[[proxies]]
name = "smb"
type = "tcp"
localIP = "127.0.0.1"
localPort = 445
remotePort = 4445
EOF
```

```bash
docker run --restart=always --network host -d -v $PWD/frpc.toml:/etc/frp/frpc.toml --name frpc snowdreamtech/frpc
```

> 旧版 frp（< v0.52）使用 `frps.ini`/`frpc.ini`，键名为 `bind_port`、`token`、`[ssh]` 等下划线风格；迁移时对照[官方配置说明](https://gofrp.org/zh-cn/docs/reference/common/)。