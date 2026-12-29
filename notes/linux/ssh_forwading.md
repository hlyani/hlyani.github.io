# SSH 端口转发

阅读示例时先标注监听地址、发起目标连接的节点和目标服务的位置。只供本机使用的监听端口应绑定回环地址。基础连接设置见 [SSH](ssh.md)。示例中的 REMOTE_HOST、HOST_A、HOST_B 为占位主机名。

* C 表示压缩数据传输
* f 表示认证完成后转入后台，没有 shell 的不可登录账号也能使用
* N 表示不执行脚本或命令
* g 表示允许远程主机连接转发端口

* -L 本地转发
* -R 远程转发

* -D port
  指定一个本地机器的“动态”应用程序端口转发。工作原理是这样的：本地机器上分配了一个 socket 侦听 port 端口，一旦这个端口上有了连接，该连接就经过安全通道转发出去，根据应用程序的协议可以判断出远程主机将和哪里连接。目前支持 SOCKS4 和 SOCKS5 协议，ssh 将充当 SOCKS 服务器。只有 root 才能转发特权端口。可以在配置文件中指定动态端口的转发。

## 1、将本机 6300 端口转发到远端 1521 端口

> 本机(运行这条命令的主机)打开6300端口, 通过加密隧道映射到远程主机 REMOTE_HOST 的1521端口(使用远程主机oracle用户). 在本机上用netstat -an|grep 6300可看到. 简单说,本机的6300端口就是远程主机 REMOTE_HOST 的1521端口.

```bash
ssh -CfNg -L 6300:127.0.0.1:1521 oracle@REMOTE_HOST
```

## 2、将本机 81 端口转发到远端 4443 端口

> 例：（HOST_A 执行）使用 HOST_A 的81端口，转发到 HOST_B 的4443端口。本机 81 为特权端口，需 root 执行。

```bash
ssh -CfNg -L 81:127.0.0.1:4443 root@HOST_B
```

## 3、将远端的 1521 端口转发到本机的 6300 端口

> 作用同上, 只是在远程主机 REMOTE_HOST 上打开1521端口, 来映射本机的6300端口. 远端监听默认只绑定远端回环地址，需远端 sshd 开启 GatewayPorts 才对外可达。

```bash
ssh -CfNg -R 1521:127.0.0.1:6300 oracle@REMOTE_HOST
```

## 4、将远端的 81 端口转发到本机 4443 端口

> 例：（HOST_B 执行）让远程（HOST_A）的81端口，转发到（HOST_B）4443端口

```bash
ssh -CfNg -R 81:127.0.0.1:4443 root@HOST_A
```

## 5、指定一个本地机器的“动态”应用程序端口转发

```bash
ssh -C -f -N -g -D listen_port user@Tunnel_Host
```

来源：[SSH 端口转发详解（zfl9）](https://www.zfl9.com/ssh-port-forwarding.html)