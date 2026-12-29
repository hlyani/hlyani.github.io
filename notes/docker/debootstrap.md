# debootstrap 构建基础镜像

> 构建基础的 rootfs —> 配置基础系统参数 —> 部署用户自定义软件 —> 清理系统 —> 打包为容器镜像 —> 测试镜像 —> 发布仓库

[https://docs.docker.com/develop/develop-images/baseimages/](https://docs.docker.com/develop/develop-images/baseimages/)

## 一、Ubuntu

### 1、安装 debootstrap

```bash
apt install -y debootstrap
```

### 2、创建 rootfs 存放位置

```bash
mkdir -p /opt/diros
cd /opt/diros
```

### 3、构建基础 Ubuntu 20.10 groovy 的 rootfs

> groovy（20.10）已停止维护，常规镜像源可能不再收录，失败时改用受支持版本或 old-releases 源。

```bash
debootstrap --verbose --arch=amd64 groovy /opt/diros http://mirrors.aliyun.com/ubuntu
#debootstrap --verbose --arch=amd64 bionic /opt/diros https://mirrors.tuna.tsinghua.edu.cn/ubuntu
```

### 4、配置基础系统参数

```bash
chroot /opt/diros/ /bin/bash
```

```bash
apt update
apt upgrade
apt -y install vim locales
```

```bash
dpkg-reconfigure locales
cp /usr/share/zoneinfo/Asia/Shanghai /etc/localtime

tee /etc/lsb-release <<-'EOF'
ID=Intewell
NAME="Intewell-Linux"
VERSION=""
VERSION_ID=
EOF
```

```bash
rm -rf /tmp/*
apt clean

exit
```

### 5、打包并创建 docker 镜像

```bash
tar -C /opt/diros/ -cv . | docker import - diros
```

```bash
#tar --numeric-owner --exclude=/proc --exclude=/sys --exclude=/diros.tar -cvf diros.tar /
tar --numeric-owner --exclude=/proc --exclude=/sys -cvf diros.tar /
cat diros.tar | docker import - diros

tar --numeric-owner --exclude=/proc --exclude=/sys -C / -cv . | docker import - diros
```

### 6、测试

```bash
docker run diros cat /etc/lsb-release
```

## 二、Centos

### 1、下载 moby

```bash
git clone https://github.com/moby/moby
```

```bash
#git checkout 20.10
cd moby/contrib/
```

### 2、构建

```bash
./mkimage-yum.sh centos
```

```bash
docker images
```

## 三、FROM scratch

静态编译与 scratch 的更多说明见 [Docker 安装与操作](docker.md) 的 scratch 小节。

```bash
mkdir /opt/tmp
cd /opt/tmp
```

```bash
vim Dockerfile
```

```dockerfile
FROM scratch
ADD hello /
CMD ["/hello"]
```

```bash
wget https://raw.githubusercontent.com/docker-library/hello-world/master/hello.c
```

```bash
docker run --rm -it -v $PWD:/build ubuntu:16.04
# 以下在容器内执行
container# apt-get update && apt-get install -y build-essential
container# cd /build
container# gcc -o hello -static -nostartfiles hello.c
```

```bash
docker build --tag hello .
```

```bash
docker run --rm hello
```

## 四、多阶段编译

将上一节的 `hello.c` 改为多阶段构建：编译阶段产出静态二进制，最终阶段只保留产物。下一节的 Buildah 沿用同一 `Dockerfile` 与上下文，方便比较输出。

```dockerfile
FROM gcc AS builder
COPY hello.c .
RUN gcc -o hello -static -nostartfiles hello.c

FROM scratch
COPY --from=builder /hello /hello
CMD ["/hello"]
```

```bash
docker build --tag hello .
```

## 五、buildah

Buildah 的编译部署与更多用法见 [Buildah 编译与镜像构建](buildah.md)。

[Buildah push 命令参考](https://github.com/containers/buildah/blob/main/docs/buildah-push.1.md)

```bash
apt install -y buildah
yum install -y buildah
```

```bash
buildah images
```

沿用上一节的多阶段 `Dockerfile`，保持上下文和文件一致，方便比较 Docker 与 Buildah 的输出。

```bash
buildah bud -t test:latest ./
```

```bash
buildah push cbd1566b3bbb dir:./b
```

```bash
buildah push cbd1566b3bbb docker-archive:./b.tar
```
