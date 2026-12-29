# guestfish 离线查看虚拟机镜像

检查镜像内容优先使用 `guestfish --ro` 打开离线副本。先识别分区和逻辑卷，再挂载需要查看的文件系统。不要对运行中虚拟机使用可写方式打开同一磁盘。本篇讲 libguestfs 离线查看与修改；从零制作 OpenStack 镜像（virt-install、cloud-init 等）见 [OpenStack 镜像制作与属性配置](../openstack/make_openstack_image.md)。

virt-* 工具用 `-a 镜像文件` 指定磁盘镜像，或 `-d 域名` 指定 libvirt 虚拟机。

## 1、安装相关软件

```bash
yum install -y libguestfs-tools
```

> 注意：默认安装是不安装windows系统支持的，如果需要修改windows系统镜像，需要再运行如下命令。

```bash
yum install libguestfs-winsupport
```

## 2、查看镜像中的文件

```bash
virt-cat -a tmp-CentOS7.4_x86_64-20171128.img /etc/hosts
```

## 3、镜像磁盘空间使用查看

```bash
virt-df -a 镜像文件
# 或 virt-df -d 域名
```

## 4、列出指定目录内文件

```bash
virt-ls -a 镜像文件 /目录
```

## 5、显示指定文件内容

```bash
virt-cat -a 镜像文件 /文件路径
```

## 6、编辑指定文件

```bash
virt-edit -a 镜像文件 /文件路径
```

## 7、将文件拷贝到虚拟机内部

```bash
virt-copy-in -a 镜像文件 本地文件 /目标目录
```

## 8、将虚拟机内部文件拷贝出来

```bash
virt-copy-out -a 镜像文件 /源路径 本地目录
```

## 9、tar压缩文件拷贝进虚拟机并解压

```bash
virt-tar-in -a 镜像文件 archive.tar /目标目录
```

## 10、镜像内指定目录文件拷贝并压缩

```bash
virt-tar-out -a 镜像文件 /源目录 archive.tar
```

## 11、解压或者上传文件到虚拟机

```bash
virt-tar -a 镜像文件 -x /目录   # 解包导出；-u 上传
```

`virt-tar` 为旧式合并工具，建议改用 `virt-tar-in`/`virt-tar-out`。

## 12、交互的shell

```text
guestfish --rw -a CentOS-6-x86_64-GenericCloud.qcow2

><fs> run
><fs> list-filesystems
/dev/sda1: ext4
><fs> mount /dev/sda1 /
><fs> edit /etc/fstab
><fs> umount /
><fs> exit
```

## 13、格式转换工具 virt-convert

```text
virt-convert - convert virtual machines between formats
```

新版 libguestfs 中 virt-convert 已弃用，格式/平台转换建议用 virt-v2v 或 qemu-img convert。

## 14、磁盘扩容工具 virt-resize

```text
virt-resize - Resize a virtual machine disk
```

## 15、修改虚拟机镜像磁盘示例

```bash
# raw转qcow2格式
# 需要先用qemu-img命令创建一个不小于原盘的空qcow2格式镜像文件，然后使用virt-resize命令。
# 原始镜像可以是 vmware镜像vmdk、kvm镜像、ovf的镜像。
qemu-img create -f qcow2 newdisk.qcow2 15G
virt-resize --expand /dev/sda2 old.img newdisk.qcow2

# 将指定的分区扩大5G，创建一个新的镜像，比原来大5G，然后扩展
virt-resize --expand /dev/sda2 olddisk newdisk

# 将boot增加200M，剩下的空间扩充给/dev/sda2
virt-resize --resize /dev/sda1=+200M --expand /dev/sda2 \
olddisk newdisk

# lv扩展
virt-resize --expand /dev/sda2 --LV-expand /dev/vg_guest/lv_root \
olddisk newdisk
```

> 注意：
> 1、如果是扩展分区，目标磁盘文件必须大于原磁盘；
> 2、磁盘缩小比较复杂，一般要求缩小到的空间远大于文件系统的大小。