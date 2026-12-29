# Alpine 与 Ubuntu 切换软件源

要制作本地镜像，请看[搭建离线 APT 仓库](linux/linux_source.md)。

> 文中 `192.0.2.x` 为文档保留的示例地址，使用时替换为实际内网镜像地址。

## 一、alpine

以下命令按场景任选其一：直接写入内网镜像，或把官方默认域名替换为国内镜像。

```bash
echo -e "http://192.0.2.90:81/alpine/alpine/v3.13/main/\nhttp://192.0.2.90:81/alpine/alpine/v3.13/community/" > /etc/apk/repositories
```

```bash
sed -i 's/dl-cdn.alpinelinux.org/mirrors.ustc.edu.cn/g' /etc/apk/repositories
```

```bash
sed -i 's/dl-cdn.alpinelinux.org/mirrors.aliyun.com/g' /etc/apk/repositories
```

```bash
sed -i 's/dl-cdn.alpinelinux.org/mirrors.tuna.tsinghua.edu.cn/g' /etc/apk/repositories
```

## 二、ubuntu

```bash
sed -i "s@http://.*archive.ubuntu.com@https://mirrors.tuna.tsinghua.edu.cn@g" /etc/apt/sources.list
sed -i "s@http://.*security.ubuntu.com@https://mirrors.tuna.tsinghua.edu.cn@g" /etc/apt/sources.list
```

### 1、x86

模板中的 `DIB_RELEASE` 为发行版代号（示例 focal 即 20.04），`DIB_RESOURCE` 为镜像地址，按实际替换。

```bash
echo "deb DIB_RESOURCE DIB_RELEASE main restricted universe multiverse
deb-src DIB_RESOURCE DIB_RELEASE main restricted universe multiverse

deb DIB_RESOURCE DIB_RELEASE-security main restricted universe multiverse
deb-src DIB_RESOURCE DIB_RELEASE-security main restricted universe multiverse

deb DIB_RESOURCE DIB_RELEASE-updates main restricted universe multiverse
deb-src DIB_RESOURCE DIB_RELEASE-updates main restricted universe multiverse

deb DIB_RESOURCE DIB_RELEASE-proposed main restricted universe multiverse
deb-src DIB_RESOURCE DIB_RELEASE-proposed main restricted universe multiverse

deb DIB_RESOURCE DIB_RELEASE-backports main restricted universe multiverse
deb-src DIB_RESOURCE DIB_RELEASE-backports main restricted universe multiverse" > /etc/apt/sources.list

DIB_RELEASE=focal
DIB_RESOURCE=http://mirrors.aliyun.com/ubuntu/
#DIB_RESOURCE=https://mirrors.tuna.tsinghua.edu.cn/ubuntu/
#DIB_RESOURCE=http://mirrors.ustc.edu.cn/ubuntu/

sed -i "s#DIB_RESOURCE#${DIB_RESOURCE}#g" /etc/apt/sources.list
sed -i "s#DIB_RELEASE#${DIB_RELEASE}#g" /etc/apt/sources.list
```

也可以直接写入已替换好的内容：

```bash
echo "deb http://mirrors.aliyun.com/ubuntu/ focal main restricted universe multiverse
deb-src http://mirrors.aliyun.com/ubuntu/ focal main restricted universe multiverse

deb http://mirrors.aliyun.com/ubuntu/ focal-security main restricted universe multiverse
deb-src http://mirrors.aliyun.com/ubuntu/ focal-security main restricted universe multiverse

deb http://mirrors.aliyun.com/ubuntu/ focal-updates main restricted universe multiverse
deb-src http://mirrors.aliyun.com/ubuntu/ focal-updates main restricted universe multiverse

deb http://mirrors.aliyun.com/ubuntu/ focal-proposed main restricted universe multiverse
deb-src http://mirrors.aliyun.com/ubuntu/ focal-proposed main restricted universe multiverse

deb http://mirrors.aliyun.com/ubuntu/ focal-backports main restricted universe multiverse
deb-src http://mirrors.aliyun.com/ubuntu/ focal-backports main restricted universe multiverse" > /etc/apt/sources.list
```

### 2、arm64

arm64 等 ports 架构使用 `ubuntu-ports` 仓库，而不是 `ubuntu`。

```bash
echo "deb DIB_RESOURCE DIB_RELEASE main restricted universe multiverse
deb-src DIB_RESOURCE DIB_RELEASE main restricted universe multiverse

deb DIB_RESOURCE DIB_RELEASE-security main restricted universe multiverse
deb-src DIB_RESOURCE DIB_RELEASE-security main restricted universe multiverse

deb DIB_RESOURCE DIB_RELEASE-updates main restricted universe multiverse
deb-src DIB_RESOURCE DIB_RELEASE-updates main restricted universe multiverse

deb DIB_RESOURCE DIB_RELEASE-proposed main restricted universe multiverse
deb-src DIB_RESOURCE DIB_RELEASE-proposed main restricted universe multiverse

deb DIB_RESOURCE DIB_RELEASE-backports main restricted universe multiverse
deb-src DIB_RESOURCE DIB_RELEASE-backports main restricted universe multiverse" > /etc/apt/sources.list

DIB_RELEASE=focal
DIB_RESOURCE=https://mirrors.aliyun.com/ubuntu-ports/
#DIB_RESOURCE=https://mirrors.tuna.tsinghua.edu.cn/ubuntu-ports/
#DIB_RESOURCE=http://mirrors.ustc.edu.cn/ubuntu-ports/

sed -i "s#DIB_RESOURCE#${DIB_RESOURCE}#g" /etc/apt/sources.list
sed -i "s#DIB_RELEASE#${DIB_RELEASE}#g" /etc/apt/sources.list
```
