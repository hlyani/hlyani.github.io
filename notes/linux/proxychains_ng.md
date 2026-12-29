# proxychains-ng 代理工具

这里只记录旧版命令行代理环境。排查连接差异时，先确认程序是否有自己的代理设置，再核对进程继承的环境变量。避免在共享日志中记录含认证信息的代理地址。

> 文中 `192.0.2.x` 为文档保留的示例地址，替换为实际 SOCKS 代理地址。通用代理配置见[Linux 与开发工具代理配置](../proxy.md)。

## 1、安装git、gcc

```bash
yum -y install git gcc
```

## 2、下载源码

```bash
git clone https://github.com/rofl0r/proxychains-ng
```

## 3、生成配置文件

```bash
cd proxychains-ng
./configure --prefix=/usr --sysconfdir=/etc
```

## 4、编译

```bash
make
make install
make install-config
```

## 5、修改配置文件 /etc/proxychains.conf

把默认的 socks4 代理行：

```text
socks4  127.0.0.1 9050
```

改为实际的 socks5 代理：

```text
socks5  192.0.2.81 1080
```

## 6、使用、测试

```bash
proxychains4 curl www.google.com
```
