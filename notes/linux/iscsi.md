# iSCSI 目标与客户端配置

服务端导出 LUN，客户端登录目标后会出现新的块设备。用 `iscsiadm -m session` 与 `lsblk -f` 对照设备标识。已有文件系统的 LUN 不要重新格式化，普通文件系统也不应由多台主机同时读写挂载。

## 一、服务端

### 1、安装

```bash
yum -y install targetcli
systemctl start target
systemctl enable target
```

### 2、Create a Backstore

```text
targetcli
/backstores/fileio create file1 /tmp/disk1.img 200M write_back=false
/backstores/block create name=block_backend dev=/dev/sdb
/backstores/pscsi/ create name=pscsi_backend dev=/dev/sr0
/backstores/ramdisk/ create name=rd_backend size=1GB
```

### 3、Create an iSCSI Target

```text
targetcli
cd /iscsi
create
```

不带参数执行 `create` 会生成默认 IQN（如 `iqn.2006-04.com.example:444`）；也可以 `create iqn.2016-02.local.example:disk1` 显式指定。

### 4、Configure an iSCSI Portal

```text
cd /iscsi/iqn.2006-04.com.example:444/tpg1
portals/ create
portals/ create <服务端IP>
```

`portals/ create` 不带地址时默认创建 `0.0.0.0:3260`。

### 5、Configure ACLs

```text
cd /iscsi/iqn.2006-04.com.example:444/tpg1
acls/ create iqn.2006-04.com.example.foo:888
```

ACL 的 IQN 必须与客户端 InitiatorName 一致（见客户端第 2 步）。

### 6、Configure LUNs

```text
luns/ create /backstores/ramdisk/rd_backend
```

仅测试环境可不做 ACL 限制，改用演示模式（在 tpg1 目录下）：

```text
set attribute authentication=0
set attribute generate_node_acls=1
set attribute demo_mode_write_protect=0
```

> 警告：`clearconfig confirm=True` 会清空全部 targetcli 配置，只用于重置实验环境，不要混入正常配置流程。

### 7、targetcli 全局选项（可选）

```text
set global auto_add_mapped_luns=false
set global auto_cd_after_create=false
```

前者让新建 LUN 不自动映射到已有 ACL，后者让创建对象后不自动切换目录。

## 二、客户端

### 1、安装客户端（在需要连接 iscsi 的主机中操作）

```bash
yum -y install iscsi-initiator-utils
```

### 2、设置授权客户端的 iqn

编辑 `/etc/iscsi/initiatorname.iscsi`，要和服务端（提供 iscsi 的服务器）acls 配置一致：

```text
InitiatorName=iqn.2006-04.com.example.foo:888
```

```bash
systemctl restart iscsid
```

### 3、发现并登录 iscsi 服务器

`-t st` 是 `--type sendtargets` 的缩写，表示发现发布的 target；`-p IP[:port]` 指定服务器地址；`-m node` 管理目标节点；`-l`（`--login`）登录，`-u`（`--logout`）登出，`-L all`/`-U all` 登录/登出全部节点。

```bash
iscsiadm -m discovery -t st -p '<服务端IP>' -l
lsblk
blkid
iscsiadm -m node -L all
iscsiadm -m node -U all
```

### 4、设置开机自动登录

```bash
sudo iscsiadm -m node -o update -n node.startup -v automatic
```
