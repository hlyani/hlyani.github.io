# OpenStack 实例管理

先用 `openstack server show 实例ID` 核实项目、当前状态与附加卷。显示状态与实际运行情况不一致时，先对照计算节点和事件记录。卷与实例的生命周期分别见 [Cinder 卷排查](delete_cinder_volume.md)。

## 一、查看虚拟机console地址

```bash
openstack console url show novatest
```

## 二、虚拟机开机启动

计算节点 `nova.conf`，宿主机重启后自动恢复实例运行状态：

```ini
[DEFAULT]
resume_guests_state_on_host_boot=true
```

## 三、将虚拟机状态改为active

```bash
nova reset-state --active fcfcb78b-4a58-49da-af39-d6c08a109db7
```

> 统一 CLI 等价命令：`openstack server set --state active <实例ID>`。重置只修改数据库中的状态，不会修复实际故障，操作前先核对计算节点上的真实运行情况。

## 四、扩展传统模式根磁盘

> 适用于本地直接管理的磁盘文件。扩展前先关机并备份；由 Nova/Cinder 管理的磁盘应优先走 `openstack server resize` 或卷扩容流程，直接在宿主机改文件会造成平台记录与实际不一致。

```bash
# 宿主机：查看并扩展磁盘文件
qemu-img info aa.qcow2 
qemu-img resize aa.qcow2 +10G

# 客户机：确认分区后扩展文件系统
lsblk
# ext4：
resize2fs /dev/vda1
# xfs（先挂载，/mnt 换成实际挂载点）：
yum install xfsprogs
xfs_growfs -d /mnt

lsblk

df -h
```

## 五、使用virsh挂载卷

> 在宿主机用 LVM 准备逻辑卷，再通过 virsh 直挂给实例。此方式绕过 Cinder，平台不会记录该卷，仅用于应急或实验；正式环境用 `openstack server add volume`。

```bash
# 使用pvcreate转换
pvcreate /dev/xvdb4
# 查看已经存在的pv
pvdisplay
# 创建VG，同一VG名下的一组PV构成一个VG
vgcreate myVG /dev/xvdb4
# 查看VG，创建完成VG之后，才能从VG中划分一个LV
vgdisplay
# 用全部剩余空间创建LV
lvcreate -l 100%FREE -n myLV myVG
# 或按指定大小创建LV
lvcreate -L 500G -n edu myVG

mkfs -t ext4 /dev/myVG/myLV
mkfs -t ext4 /dev/myVG/edu
blkid /dev/myVG/myLV

virsh attach-disk --domain instance-00000110 --source /dev/myVG/edu --target vdb --persistent
```

## 六、resize、迁移功能

修改 nova 配置：`allow_resize_to_same_host=True` 允许 resize 到原宿主机（默认 False）；相关配置说明见 [OpenStack 常见故障与处理记录](openstack_faq.md) 的 nova 配置一节。

配置计算节点间 nova 用户 SSH 互信与 libvirt 监听（旧 Ubuntu upstart 环境示例）：

```bash
# 一、nova 用户 SSH 互信（RSA 1024 位已过时，改用 4096 或 ed25519）
ssh-keygen -f id_rsa -b 4096 -P ""
cp -a /var/lib/nova/.ssh/id_rsa.pub /var/lib/nova/.ssh/authorized_keys

scp /var/lib/nova/.ssh/id_rsa root@otherHost:/var/lib/nova/.ssh/id_rsa
scp /var/lib/nova/.ssh/authorized_keys root@otherHost:/var/lib/nova/.ssh/authorized_keys

chown nova:nova /var/lib/nova/.ssh/id_rsa /var/lib/nova/.ssh/authorized_keys

# 二、libvirt 监听配置
vim /etc/libvirt/libvirtd.conf
```

```ini
listen_tls = 0
listen_tcp = 1
tcp_port = "16509"
listen_addr = "0.0.0.0"
unix_sock_group = "root"
auth_tcp = "none"
```

> `auth_tcp = "none"` 表示 TCP 连接不认证，只能用于隔离的管理网络；生产环境应使用 TLS 或 SASL。`unix_sock_group` 按发行版设置（常见为 `libvirt`/`libvirtd`）。

```bash
vim /etc/init/libvirt-bin.conf
```

```text
env libvirtd_opts="-d -l"
```

```bash
vim /etc/init/nova-compute.conf
```

```text
exec start-stop-daemon --start --chuid root --exec /usr/bin/nova-compute -- --config-file=/etc/nova/nova.conf --config-file=/etc/nova/nova-compute.conf
```

```bash
service libvirt-bin restart

virsh -c qemu+tcp://compute2/system
```

> `/etc/init/*.conf` 与 `service libvirt-bin` 仅适用于旧 Ubuntu upstart 环境；systemd 环境改 `/etc/libvirt/libvirtd.conf` 后用 `systemctl restart libvirtd`，监听参数由 `libvirtd -l` 或 socket 激活控制。

## 七、修改linux密码

cloud-config 用户数据示例（写入 userdata 文件，首行必须是 `#cloud-config`）：

```yaml
#cloud-config
chpasswd:
  list: |
    root:<口令>
  expire: False
```

```bash
openstack server create --user-data userdata --flavor <flavor> --image <镜像ID> --network <网络ID> <实例名>
```

或直接传入脚本（旧写法为 `nova boot --user-data=userdata ...`，需补齐 flavor、image 等参数）：

```bash
#!/bin/sh
passwd <<EOF
<口令>
<口令>
EOF
```

## 八、修改cpu quota

```bash
openstack quota list --compute
openstack quota set --cores 200 c2978d74024447b7bf0cacbd4b4e9af6
#openstack quota set --cores -1 c2978d74024447b7bf0cacbd4b4e9af6
```

## 九、恢复虚拟机ERROR状态

> 可能是因为该虚拟机所属的宿主机down机了，但上面虚拟机一直处于硬重启状态，所以这台虚拟机肯定是无法迁移或疏散出去的，因此疏散主机就会报下面错误咯。

### 1、找出该VM的id。

```bash
openstack server list --all-projects
```

### 2、重置状态并重启

```bash
# 重置错误状态（统一 CLI：openstack server set --state active <uuid>）
nova reset-state --active <uuid>

# 软重启
nova reboot <uuid>

# 硬重启
nova reboot --hard <uuid>

# 关机
nova stop <uuid>

# 开机
nova start <uuid>
```

### 3、数据库订正（仅限最后手段）

> 直接改库会绕过 Nova 的状态机，可能造成平台记录与宿主机实际状态不一致。仅在服务异常、常规命令无效时使用：先备份数据库、确认实例真实电源状态，必要时停掉相关 nova 服务后再操作，改完用硬重启复验。

```sql
use nova;

select * from instances where uuid='xxxxx'\G;

update instances set vm_state='active' where uuid='xxxxx';

update instances set power_state=1 where uuid='xxxxx';
```
