# 从 ISO 提取 Docker 镜像

ISO 中可能同时含安装程序、内核和压缩根文件系统。导入前检查根目录层级与目标架构。容器共享宿主机内核，ISO 的引导菜单和内核参数不会随文件系统导入而生效。

## 一、转换

### 1、准备 iso

> 例： ubuntu-16.04.6-desktop-amd64.iso

### 2、安装工具 squashfs-tools

```bash
yum install -y squashfs-tools
```

### 3、创建两个目录

```bash
mkdir rootfs unsquashfs
```

### 4、挂载 iso

```bash
mount -o loop ubuntu-16.04.6-desktop-amd64.iso rootfs
```

### 5、找到 filesystem.squashfs 文件路径

```bash
find . -type f | grep filesystem.squashfs
```

```text
./rootfs/casper/filesystem.squashfs
./rootfs/casper/filesystem.squashfs.gpg
```

### 6、使用 unsquashfs 解压 filesystem.squashfs 到 unsquashfs 文件夹

```bash
unsquashfs -f -d unsquashfs/ rootfs/casper/filesystem.squashfs
```

### 7、压缩并导入到 docker

```bash
tar -C unsquashfs -c . | docker import - ubuntu/myimg
```

### 8、查看

```bash
docker images | grep "ubuntu/myimg"
```

## 二、安装桌面

### 1、clone 以下项目

[https://github.com/hlyani/docker-ubuntu-desktop.git](https://github.com/hlyani/docker-ubuntu-desktop.git)

```bash
git clone https://github.com/hlyani/docker-ubuntu-desktop.git
```

### 2、修改 dockerfile 文件，将镜像改为刚才构建好的

```dockerfile
FROM ubuntu/myimg

ENV DEBIAN_FRONTEND noninteractive
ENV USER root

COPY sources.list /etc/apt/

RUN apt-get update && \
    apt-get install -y --no-install-recommends ubuntu-desktop && \
    apt-get install -y gnome-panel gnome-settings-daemon metacity nautilus gnome-terminal && \
    apt-get install -y tightvncserver && \
    mkdir /root/.vnc

ADD xstartup /root/.vnc/xstartup
ADD passwd /root/.vnc/passwd

RUN chmod 600 /root/.vnc/passwd

CMD /usr/bin/vncserver :1 -geometry 1280x800 -depth 24 && tail -f /root/.vnc/*:1.log

EXPOSE 5901
```

### 3、测试、运行构建好的镜像

> vnc://<host>:5901
>
> password: password

```bash
docker build -t my-ubuntu-desktop .
docker run -dp 5901:5901 my-ubuntu-desktop
```

上游预构建镜像也可直接运行：

```bash
docker run -dp 5901:5901 queeno/ubuntu-desktop
```
