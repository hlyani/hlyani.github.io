# virt-manager 安装与连接

连接成功却看不到实例时，在 virt-manager 和命令行分别核对连接 URI、远端主机与用户。若 `virsh list --all` 也为空，先检查 [libvirt 连接](libvirt.md)。

## 一、CentOS

### 1、安装相关软件

```bash
yum install -y virt-manager xorg-x11-xauth
```

或安装完整虚拟化套件：

```bash
yum install -y qemu-kvm qemu-img virt-manager libvirt libvirt-python libvirt-client virt-install virt-viewer bridge-utils
```

## 二、Ubuntu

### 1、安装软件

```bash
apt install -y qemu qemu-kvm qemu-system-arm qemu-efi-aarch64 qemu-utils libvirt-daemon libvirt-clients bridge-utils virt-manager
```

### 2、重启 libvirt

```bash
systemctl restart libvirtd
```

### 3、配置网桥

按 [Netplan 网桥配置](net_bridge.md) 创建网桥。远程主机修改网络时先保留控制台访问方式，确认接口名称与网关。

### 4、重启网络、查看网桥状态

```bash
netplan apply
networkctl status br0
```

### 5、使用

```bash
virt-manager
```

## 三、常见问题

### 1、virt-manager 方格乱码的问题

解决CentOS和Ubuntu下virt-manager方格乱码的问题，virt-manager显示乱码的解决方法，安装相应字体：

```bash
# ubuntu下：
apt install font-manager
apt install fonts-arphic-ukai
apt install ttf-wqy-zenhei xfonts-wqy ttf-wqy-microhei
apt install fonts-cwtex-fs
apt install ttf-hanazono
apt install ttf-mscorefonts-installer

# CentOS下安装：
yum install -y dejavu-lgc-sans-fonts
```

### 2、打印运行日志

```bash
virt-manager --no-fork
```

### 3、virt-install ERROR internal error process exited while connecting to monitor

```text
ERROR internal error process exited while connecting to monitor: char device redirected to /dev/pts/2
kvm: -drive file=/home/user/kvm/test.img,if=none,id=drive-ide0-0-0,format=raw: could not open disk image
/home/user/kvm/test.img: Permission denied
```

解决：编辑 `/etc/libvirt/qemu.conf` 添加内容如下，这样root就有操作的权限了（注意使用英文引号）：

```text
user = "root"
# The group for QEMU processes run by the system instance. It can be
# specified in a similar way to user.
group = "root"
# Whether libvirt should dynamically change file ownership
# to match the configured user/group above. Defaults to 1.
# Set to 0 to disable file ownership changes.
dynamic_ownership = 0
```

```bash
systemctl restart libvirtd
# Ubuntu 旧版服务名为 libvirt-bin：service libvirt-bin restart
```

> 注意：以 root 运行 QEMU 仅作排障示例，生产不建议；更安全的做法是调整镜像目录属主/权限或 ACL，让 qemu 用户可访问。

### 4、virt-manager 输入字符响应两次的问题

```text
1、打开Xbrowser.exe之后，点击最上面的工具。
2、点击Xconfig开始。
3、右键点击Default Profile,选择属性
4、在打开的界面选择高级。取消XKEYBOARD的勾选。
```

### 5、删除默认网桥 virbr0

```bash
virsh net-list
virsh net-autostart --disable default
virsh net-destroy default
systemctl restart libvirtd
```

### 6、docker0 与 libvirt br0 网桥冲突问题

```bash
touch /etc/docker/daemon.json
vim /etc/docker/daemon.json
```

```json
{
  "bridge": "br0",
  "default-gateway": "192.168.0.1"
}
```

```bash
systemctl daemon-reload
systemctl restart docker
```