# Docker 挂载 USB 设备

先通过 `lsusb` 对照厂商和产品 ID，拔插后重新确认设备节点。容器只映射目标设备和实际需要的权限，避免为访问单个 USB 设备开放整台宿主机。

## 一、基础准备

### 1、部署 docker 环境，拉取或构建带vnc的docker镜像

[https://hub.docker.com/r/x11vnc/desktop](https://hub.docker.com/r/x11vnc/desktop)

```bash
git clone https://github.com/hlyani/docker-ubuntu-vnc-desktop.git
```

```bash
git clone https://github.com/hlyani/x11vnc-desktop.git
```

```bash
docker pull x11vnc/desktop
```

```bash
docker pull centminmod/docker-ubuntu-vnc-desktop
```

### 2、查看主机 usb 设备

```bash
apt -y install usbutils
```

```bash
lsusb  -D /dev/bus/usb/001/001
lsusb -s 001:001
```

### 3、查看视频设备

```bash
ls /dev/video*
```

### 4、按设备映射

摄像头一般映射 `/dev/video0`，串口设备映射实际的 `/dev/ttyUSB0`。先用一次性容器确认节点可见，再配置图形环境。无需为单个设备开启特权模式或共享宿主机网络。

```bash
docker run --rm --device=/dev/video0 ubuntu ls -l /dev/video0
```

以下图形环境示例还涉及 X11 和 GPU 访问。只在可信的本机测试环境中按需使用。

```bash
docker run -it --rm --device=/dev/video0 -e DISPLAY=unix$DISPLAY -v /tmp/.X11-unix:/tmp/.X11-unix whynot0/opencamrea:v1
```

```bash
docker run -it --rm --runtime=nvidia -v /dev/bus/usb:/dev/bus/usb -e NVIDIA_VISIBLE_DEVICES=0 -v /tmp/.X11-unix:/tmp/.X11-unix -e DISPLAY=unix$DISPLAY cwaffles/openpose-python
```

```bash
docker run -t -i --device=/dev/ttyUSB0 ubuntu bash
```

## 二、挂载摄像头并显示视频

[https://blog.csdn.net/weixin_40922744/article/details/103245166](https://blog.csdn.net/weixin_40922744/article/details/103245166)

[https://yq.aliyun.com/articles/606756 ](https://yq.aliyun.com/articles/606756)

### 1、安装摄像头第三方软件

```bash
apt install -y camorama
```

```bash
apt install -y cheese
```

### 2、运行

```bash
camorama
```

```bash
cheese
```

```bash
apt-get install guvcview
guvcview -d /dev/video0
```
