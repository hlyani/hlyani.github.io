# XenServer 虚拟机管理

操作前记录资源池、宿主机、VM 和存储库的 UUID。同名虚拟机或快照容易混淆。迁移前核对目标网络与存储库能否被目标主机访问。

## 1、xenserver xva 转 raw

```bash
wget https://github.com/eriklax/xva-img/archive/master.zip
unzip master.zip
cd xva-img-master
apt-get -y install build-essential libssl-dev
cmake .
make install
mkdir my-virtual-machine
tar -xf <.xva file> -C my-virtual-machine
chmod -R 755 my-virtual-machine
xva-img -p disk-export my-virtual-machine/Ref\:1/ disk.raw
# dd if=win8.1.img of=/dev/desktop-xen/Win8.1 bs=64M
```

## 2、xenserver虚拟机开机自动启动

查看所有的 pool 并设置 pool 自动启动：

```bash
xe pool-list
```

```text
uuid ( RO)                : c7d7a7e4-77ad-e6a6-c935-4cba102881a8
          name-label ( RW):
    name-description ( RW):
              master ( RO): b35d1618-ad4e-4830-89da-d93788e9f082
          default-SR ( RW): 85280950-f08d-9e4d-5e51-f0ec4e221a7a
```

设置 pool 的自动启动：

```bash
xe pool-param-set uuid=c7d7a7e4-77ad-e6a6-c935-4cba102881a8 other-config:auto_poweron=true
```

列出所有的虚拟机：

```bash
xe vm-list
```

```text
uuid ( RO)           : adad6140-1cc8-30e9-dc4d-05fb426eaf4e
     name-label ( RW): MYSQL-MASTER
    power-state ( RO): running
uuid ( RO)           : 8e342f09-3a87-604e-11f4-96b37b8bcc40
     name-label ( RW): Windows Server 2003 (64-bit)
    power-state ( RO): running
uuid ( RO)           : d7432a76-0486-492c-84f6-eab02c52af54
     name-label ( RW): Control domain on host: xenserver
    power-state ( RO): running
```

设置所有虚拟机开机自动启动：

```bash
for i in `xe vm-list params=uuid --minimal|sed 's/,/ /g'`;do xe vm-param-set uuid=$i other-config:auto_poweron=true;done
```

如果只需要设置单台虚拟机自动启动，则根据虚拟机的 UUID 来指定 auto_poweron=true，例如指定上面 MYSQL-MASTER 这台虚拟机自动启动：

```bash
xe vm-param-set uuid=adad6140-1cc8-30e9-dc4d-05fb426eaf4e other-config:auto_poweron=true
```

## 3、xenserver Bonding LACP

```bash
bond45_uuid=`xe network-create name-label=bond45`
host_uuids=`xe host-list|grep uuid|awk '{print $5}'`

for host_uuid in $(echo $host_uuids | awk '{print;}')
do
    host_eth4_pif=`xe pif-list host-uuid=$host_uuid device=eth4|grep -E '^uuid'|awk '{print $5}'`
    host_eth5_pif=`xe pif-list host-uuid=$host_uuid device=eth5|grep -E '^uuid'|awk '{print $5}'`
    xe bond-create network-uuid=$bond45_uuid pif-uuids=$host_eth4_pif,$host_eth5_pif mode=lacp
done
```

## 4、为xenserver挂载磁盘

### 1) 分区与 LVM

fdisk 交互步骤（对 /dev/nvme0n1）：

```text
n    新建分区
p    分区类型为主分区
enter
enter

t    修改分区格式
8e   类型改为8e LVM
p    查看当前分区
w    写入分区
```

```bash
fdisk /dev/nvme0n1
partprobe    # 使分区表生效，无需重启

pvcreate /dev/nvme0n1 --config global{metadata_read_only=0}  # 使用pvcreate转换
pvdisplay    # 查看已经存在的pv

vgcreate nvme0n1VG /dev/nvme0n1 --config global{metadata_read_only=0}  # 创建VG，同一VG名下的一组PV构成一个VG
vgdisplay    # 查看VG，创建完成VG之后，才能从VG中划分一个LV

lvcreate -l 100%FREE -n nvme0n1LV nvme0n1VG --config global{metadata_read_only=0}  # 创建LV，并把VG所有剩余空间分给LV
lvdisplay    # 显示LV的信息
```

> 注意：上面按整盘 /dev/nvme0n1 创建 PV。若已按 fdisk 步骤分区，PV/VG 应建在分区（如 /dev/nvme0n1p1）上；整盘做 PV 时可跳过 fdisk 分区步骤。`--config global{metadata_read_only=0}` 用于绕过 XenServer 对 LVM 元数据的只读限制。

### 2) 格式化与挂载

```bash
mkfs.ext4 /dev/nvme0n1VG/nvme0n1LV    # 对LV进行格式化，然后LV才能存储资料

blkid /dev/nvme0n1VG/nvme0n1LV

mkdir /nvme0n1

# 用 blkid 查到的 UUID 追加一行到 fstab（注意是 >> 追加，原记录 > 会清空 fstab）
echo 'UUID=a5d3a67a-aad4-4eea-91ce-1b1fc56ffe9f  /nvme0n1 ext4 defaults 0 0' >>/etc/fstab

mount -a
# 或手动挂载：mount /dev/nvme0n1VG/nvme0n1LV /nvme0n1

df -hP
```

### 3) 创建 SR

```bash
host_uuids=`xe host-list|grep uuid|awk '{print $5}'`

xe sr-create content-type=user device-config:device=/dev/nvme0n1VG/nvme0n1LV host-uuid=12244cc8-1958-40e1-a4a3-24a1a3542293 name-label="Local storage2" shared=false type=lvm

df -h    # 检查linux服务器的文件系统的磁盘空间占用情况
cat /proc/partitions
ll /dev/disk/by-id
```

按设备路径创建本地 LVM SR 的几种写法：

```bash
xe sr-create content-type=user device-config:device=/dev/disk/by-id/<scsi-xxxxxxxxxxxxxxxxxxxxxxxxx> host-uuid=<host-uuid> name-label="Local Storage 2" shared=false type=lvm
# 或
xe sr-create content-type=user device-config:device=/dev/disk/by-id/<cciss-xxxxxxxxxxxxxxxxxxxxxxxxx> host-uuid=<host-uuid> name-label="Local Storage 2" shared=false type=lvm
# 或
xe sr-create content-type=user device-config:device=/dev/<sdx> host-uuid=<host-uuid> name-label="Local Storage 2" shared=false type=lvm
```

原记录中的另外两条尝试（保留备查）：

```bash
# 原记录缺 device= 键，已补全；device-config:device 应指向 LV 设备路径
xe sr-create content-type=user device-config:device=/dev/XSLocalEXT-83a61471-2405-72b3-a594-f1042329fd0b/83a61471-2405-72b3-a594-f1042329fd0b host-uuid=e2cde32e-aa28-4f25-8941-67fc0d398d3d name-label="Local storage" shared=false type=lvm

xe sr-create content-type=user device-config:device=/dev/XSLocalEXT-37269b49-a03b-af83-5dc0-d298f7fa3a72/nvme0n1LV host-uuid=966b29da-7834-4438-a70e-b3eca14cea1e name-label="Local Storage2" shared=false type=lvm
```

> XSLocalEXT-* 是 ext 类型 SR 的 VG 命名；type=lvm 的 SR 应使用自建 VG 下的 LV 路径，混用 ext SR 的 VG 会破坏原有存储，操作前先 `vgdisplay`、`lvdisplay` 确认。

### 4) 删除 SR

```bash
# 找到要删除的sr
xe sr-list
xe pbd-list sr-uuid=<sr-uuid>

# 断开连接
xe pbd-unplug uuid=<pbd-uuid>

# 删除sr
xe sr-destroy uuid=<sr-uuid>
# 或仅从数据库移除记录
xe sr-forget uuid=<sr-uuid>
```

### 5) ISO 存储域

```bash
lvcreate -L 10GB -n localiso <VG Name> --config global{metadata_read_only=0}

mkdir /iso

mkfs.ext4 /dev/<VG Name>/localiso
# 用 blkid 查到的 UUID 追加一行到 fstab（>> 追加，勿用 > 覆盖）
echo 'UUID=b92d4e6d-135d-498d-8e52-58f4f4002dee  /iso ext4 defaults 0 0' >>/etc/fstab

mount -a
df -hP
xe sr-create name-label=iso_image type=iso device-config:location=/iso device-config:legacy_mode=true content-type=iso
```