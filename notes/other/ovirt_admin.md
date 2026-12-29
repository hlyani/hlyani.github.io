# oVirt 身份集成、备份和运维

[安装和编译](ovirt.md) · 本文保留早期 oVirt 环境的操作记录。备份和恢复前先核对版本、目标数据库及可用的恢复点。

> 下文主机地址均为占位符或示例地址，部署时替换为实际规划；口令用占位符表示。

## 一、Hosted Engine

[oVirt 部署与管理文档](https://www.ovirt.org/documentation/)

### 1、安装部署hosted-engine

```bash
yum -y install http://resources.ovirt.org/pub/yum-repo/ovirt-release41.rpm

# ==== nfs搭建 ====
systemctl restart nfs

mkdir /data
chown -R vdsm:kvm /data

# 追加导出配置（>> 追加，勿用 > 覆盖 /etc/exports）
echo "/data *(rw,sync,no_subtree_check,all_squash,anonuid=36,anongid=36)" >> /etc/exports

exportfs -r

showmount -e

yum install ovirt-hosted-engine-setup

hosted-engine --deploy
```

### 2、在页面添加额外的host（主机）

先添加一个存储域，然后：主机 → 新建 → 承载的引擎 → 选择承载引擎部署操作 → 部署。

## 二、用户管理

> ovirt存在两种用户域：本地域和外部域。平台安装过程中会创建一个“internal domain”默认本地域和默认用户admin。在本地域创建的用户为本地用户，在外部域创建的为目录用户。
> 可以通过ovirt-aaa-jdbc-tool来创建和管理本地用户（aaa是Authentication, Authorization and Accounting的缩写）。

### 1、外部域

1、搭建Active Directory和DNS。

2、Active Directory 用户和计算机 → ad.com → Users → 右键（新建） → 用户。

> 注意：1、非管理账户 2、时钟同步

ovirt可以连接外部目录服务器添加外部域，支持的目录服务器包括：

- 389ds
- 389ds RFC-2307 Schema
- Active Directory
- FreeIPA
- Red Hat Identity Management (IdM)
- Novell eDirectory RFC-2307 Schema
- OpenLDAP RFC-2307 Schema
- OpenLDAP Standard Schema
- Oracle Unified Directory RFC-2307 Schema
- RFC-2307 Schema (Generic)
- Red Hat Directory Server (RHDS)
- Red Hat Directory Server (RHDS) RFC-2307 Schema
- iPlanet

> ovirt使用插件ovirt-engine-extension-aaa-ldap来配置外部域。
> 参考 <https://superlc320.gitbooks.io/samba-ldap-centos7/ldap_+_centos_7.html> 配置OpenLDAP服务。

运行配置向导：

```bash
ovirt-engine-extension-aaa-ldap-setup
```

> 参考 <https://github.com/oVirt/ovirt-engine-extension-aaa-ldap>
> 将/ad/. (Active Directory) 或者 examples/simple/. 下的文件复制到 /etc/ovirt-engine 并更改文件名和配置中的vars.* (用户名及密码等)

登录测试：

```bash
ovirt-engine-extensions-tool aaa login-user \
        --profile=@PROFILE@ --user-name=@USER@
```

其中 @PROFILE@ 替换为 authn 配置中的 ovirt.engine.aaa.authn.profile.name，@USER@ 替换为要测试的用户。

### 2、本地域

> ovirt使用插件ovirt-engine-extension-aaa-jdbc来添加和配置本地域。当自己添加aaa-jdbc文件时需要配置postgresql作为aaa-jdbc插件的数据库。
> 参考 <https://github.com/oVirt/ovirt-engine-extension-aaa-jdbc>

1) 创建数据库用户和数据库：

```bash
su - postgres -c "psql -d template1 << __EOF__
    create user DB_USER password 'DB_PASSWORD';
    create database DB_NAME owner DB_USER template template0
        encoding 'UTF8' lc_collate 'en_US.UTF-8' lc_ctype 'en_US.UTF-8';
__EOF__
"
```

2) 编辑 /var/lib/pgsql/data/pg_hba.conf（将 DB_NAME 和 DB_USER 替换为实际值），添加：

```text
host    DB_NAME    DB_USER    0.0.0.0/0       md5
host    DB_NAME    DB_USER    ::0/0           md5
```

这两行必须位于以下行之前：

```text
host    all        all        127.0.0.1/32    ident
host    all        all        ::1/128         ident
```

然后重启 postgresql。

3) 初始化 schema：

```bash
PGPASSWORD="DB_PASSWORD" \
    /usr/share/ovirt-engine-extension-aaa-jdbc/dbscripts/schema.sh \
    -s DB_HOST \
    -p DB_PORT \
    -d DB_NAME \
    -u DB_USER \
    -c apply
```

4) 配置 AAA profile：

```bash
cp /usr/share/ovirt-engine-extension-aaa-jdbc/examples/extension.d/authn.properties /etc/ovirt-engine/extensions.d/PROFILE-authn.properties
cp /usr/share/ovirt-engine-extension-aaa-jdbc/examples/extension.d/authz.properties /etc/ovirt-engine/extensions.d/PROFILE-authz.properties
cp /usr/share/ovirt-engine-extension-aaa-jdbc/examples/aaa/profile.properties /etc/ovirt-engine/aaa/PROFILE.properties
```

编辑这三个配置文件中的变量，然后重启 ovirt-engine。

5) 添加和管理用户：

```bash
ovirt-aaa-jdbc-tool --db-config=/etc/ovirt-engine/aaa/PROFILE.properties
```

ovirt 通过 ovirt-aaa-jdbc-tool 创建和管理本地用户/组，参考 [RHV 4.1 管理指南：命令行用户管理](https://access.redhat.com/documentation/zh-cn/red_hat_virtualization/4.1/html/administration_guide/sect-administering_user_tasks_from_the_commandline)。常用命令：

| 操作 | 命令 |
| --- | --- |
| 创建一个新用户账户 | `ovirt-aaa-jdbc-tool user add test1 --attribute=firstName=John --attribute=lastName=Doe` |
| 设置密码 | `ovirt-aaa-jdbc-tool user password-reset test1 --password-valid-to="2025-08-01 12:00:00-0800"` |
| 查看用户信息 | `ovirt-aaa-jdbc-tool user show test1` |
| 编辑用户信息 | `ovirt-aaa-jdbc-tool user edit test1 --attribute=email=jdoe@example.com` |
| 删除用户 | `ovirt-aaa-jdbc-tool user delete test1` |
| 为内部管理员用户重设密码 | `ovirt-aaa-jdbc-tool user password-reset admin --password-valid-to="2025-08-01 12:00:00Z"` |
| 禁用默认的 admin 用户 | `ovirt-aaa-jdbc-tool user edit admin --flag=+disabled` |
| 启用一个已禁用的用户 | `ovirt-aaa-jdbc-tool user edit username --flag=-disabled` |
| 创建一个新组 | `ovirt-aaa-jdbc-tool group add group1` |
| 为组添加用户（用户需已存在） | `ovirt-aaa-jdbc-tool group-manage useradd group1 --user=test1` |
| 查看组账户详情 | `ovirt-aaa-jdbc-tool group show group1` |
| 列出所有用户或组账户的信息 | `ovirt-aaa-jdbc-tool query --what=user` / `ovirt-aaa-jdbc-tool query --what=group` |
| 列出名字以字母 j 开头的用户账户信息 | `ovirt-aaa-jdbc-tool query --what=user --pattern="name=j*"` |
| 列出部门属性为 marketing 的组的信息 | `ovirt-aaa-jdbc-tool query --what=group --pattern="department=marketing"` |
| 显示所有设置 | `ovirt-aaa-jdbc-tool setting show` |
| 把所有用户账户的默认登录会话时间改为 60 分钟（默认值是 10080 分钟） | `ovirt-aaa-jdbc-tool setting set --name=MAX_LOGIN_MINUTES --value=60` |
| 更新用户账户被锁定前可登录失败的次数（默认值是 5） | `ovirt-aaa-jdbc-tool setting set --name=MAX_FAILURES_SINCE_SUCCESS --value=3` |

## 三、配置cinder

### 1、配置cinder provider

登录ovirt管理界面，点击Administration→providers，点击右上角的添加按钮，选择添加新的provider。在名称栏填入ovirt-cinder(可修改)，类型选择：Openstack Block Storage，供应商URL填写：`http://192.0.2.100:8776`（此处为openstack cinder api服务IP地址）。用户名：cinder，密码：`<CINDER_PASSWORD>`，此处为cinder用户的密码，此密码从/etc/kolla/passwords.yml 文件中的cinder_keystone_password 获取。租户名：service，验证名：`http://192.0.2.100:5000/v2.0`，此处为openstack keystone服务的认证URL。编辑完成以后点击测试，当界面弹出测试成功，访问了供应商，则表示配置成功。

### 2、配置验证密钥

配置完成provider常规配置以后，还需要配置provider的验证密钥。点击当前界面的验证密钥选项的右上角新建按钮。在弹出的规划框界面，UUID 填入cinder的UUID。此UUID从openstack服务器上的cinder.conf获取：

```text
rbd_user = cinder
rbd_secret_uuid = UUID
```

### 3、填写密钥值

值：填入此UUID对应的值。此值从ceph获取，获取方法：

```bash
ceph auth get client.cinder
```

```text
[client.cinder]
      key = <CEPH_CLIENT_KEY>
```

此处的key 就是我们需要的值。填写完成以后点击确定按钮。以上就是cinder provider的配置方法。

FAQ：rbd无法map（rbd feature disable）参考解决方法：[rbd无法map-rbd-feature-disable](http://www.zphj1987.com/2016/06/07/rbd%E6%97%A0%E6%B3%95map-rbd-feature-disable/)

## 四、backup && restore

### 1、environment

ovirt version: 4.2.2

在互联网系统中，由于数据量很大，数据对企业来说就是企业的生命，因此数据的安全性就是企业首先要考虑的，解决数据安全性的首要措施就是对数据进行备份，对于ovirt engine来说可以对ovirt整个服务器采取备份，此种备份方式安全性最高，但是耗费的资源也比较大。另外一种解决方式就是对ovirt关键的文件进行备份，比如ovirt数据库和配置文件等，接下来我们就介绍ovirt对关键数据和配置文件进行备份。

### 2、Backup

ovirt 提供专门的备份命令engine-backup 供管理员使用，具体的参数信息，用户可以使用如下命令查看：`engine-backup --help`。备份示例如下：

```bash
engine-backup --mode=backup --file=backup1 --log=backup1.log
```

- mode：表示使用的模式，这里有两个参数选择：backup（备份），restore（还原）。
- file：如果mode=backup，则此处的file是指生成的备份文件。如果mode=restore，则此处表示已经存在的供还原的文件。
- log：备份过程中生成的日志文件。

执行备份命令以后在当前目录会生成一个名为backup1 的备份文件。

### 3、Restore

前提条件：

1. 一台干净的服务器；
2. 安装ovirt-engine 但是没有set-up；
3. 主机的hostname必须与备份主机的hostname保持一致。

还原过程：先执行 Restore，再执行 engine-setup。我们在一台新安装的服务器上还原刚刚备份的backup1，使用示例如下：首先设置新服务器的网络，hostname等信息。将备份主机上生成的backup1文件和/opt/setup/answer 文件一起拷贝到新的主机。

```bash
yum install ovirt-engine
engine-backup --mode=restore --log=restore1.log --file=backup1 --provision-db --provision-dwh-db --no-restore-permissions
engine-setup --config-append=./answer --offline
```

执行完上述三条命令以后，我们可以通过网页访问还原的主机 `https://{IP}/ovirt-engine`，进入web界面我们可以看到此时还原的主机与之前备份的主机信息完全一致。参考文档：[engine-backup](https://ovirt.org/develop/release-management/features/integration/engine-backup/)

## 五、QOS

ovirt 中的 qos 包括存储、VM网络、主机网络、CPU，通过配置 qos 可以对可访问的资源进行精细的控制，创建 qos 的位置是:

```text
Compute --> 数据中心 --> 选择一个数据中心 --> qos
```

### 1、存储

存储服务质量定义了在一个存储域中的虚拟磁盘的最大吞吐级别和输入、输出操作的最大级别。为虚拟磁盘分配存储服务质量允许您对存储域的性能进行细化配置，并可以防止发生因为对一个虚拟磁盘的操作而影响到同一个存储域中的其它虚拟磁盘容量的问题。

创建 qos：

- 吞吐量：每秒数据读写量
- iops：每秒读写次数

使用 qos：在创建磁盘的时候需要选择一个磁盘配置集，而磁盘配置集可以设置 qos 属性，磁盘配置集的创建以及 qos 的创建位置是:

```text
Storage --> Domains --> 选择一个数据存储域 --> 磁盘配置集
```

创建一个配置集。

### 2、VM网络

通过设置虚拟机网络服务质量，用户可以使用一个配置集来控制独立虚拟网络控制器的网络流量。它可以控制不同网络层上的带宽，并控制网络资源使用的情况。

创建 qos：

- 转入的：这个设置对流入网络的流量进行控制。选择/取消转入的选项来启用/禁用这个设置。
  - 平均值：流入网络流量的平均速度。
  - 高峰：流入网络流量的峰值速度。
  - Burst：burst 发生时的流入网络流量的速度。
- 转出的：这个设置对流出网络的流量进行控制。选择/取消转出的选项来启用/禁用这个设置。
  - 平均值：流出网络流量的平均速度。
  - 高峰：流出网络流量的峰值速度。
  - Burst：burst 发生时的流出网络流量的速度。

使用 qos：创建虚拟机的时候需要选择一个 vnic 配置集，而 vnic 配置集可以设置 qos 属性，创建 vnic 配置集的位置是:

```text
Network --> vNIC Profiles
```

### 3、主机网络

主机网络服务质量配置主机上的网络来控制通过物理接口的网络流量。使用主机网络服务质量可以通过控制在相同的物理网络接口控制器中的网络资源使用情况来对网络性能进行微调。这可以防止因为物理网络上的一个网络有太多的网络数据造成同一个物理网络上的其它网络无法正常工作的情况出现。通过配置主机网络服务质量，可以使在同一个物理网络上的不同网络都正常工作。

创建 qos：

- 转出的：应用到转出的网络流量的设置。
  - 加权重的共享：指定一个特定网络应该被分配的逻辑连接的容量（相对于连接到同一个逻辑连接的其它网络）。准确的共享取决于在这个连接上的所有网络共享的总和。在默认情况下，它的值在 1 到 100 之间。
  - 速率限制 [Mbps]：一个网络可以使用的最大带宽。
  - 实现的速率 [Mbps]：一个网络所需的最小带宽。实现的速率并不一定可以被保证，它取决于网络的架构以及同一个逻辑连接上的其它网络的“实现的速率”设置。

使用 qos：主机网络的 qos 的使用是在创建网络的属性中进行设置的，具体的位置是:

```text
Network --> 新建
```

### 4、CPU

CPU 服务质量定义了一个集群中的虚拟机可以从运行它的主机上获得的最大计算处理能力（以所占主机的所有计算处理能力的百分比表示）。通过为一个虚拟机关联一个 CPU 服务质量，可以防止因为集群中的一个虚拟机的负载占用太多计算处理资源而影响到同一集群中其它虚拟机可以使用的资源。

创建 qos：

- 限制：指所允许的最大处理能力（以百分比的形式，但不要包括 % 符号）

使用 qos：在创建虚拟机或者编辑虚拟机的资源分配一项中可以设置 cpu 配置集，而 cpu 配置集可以设置 cpu qos 属性，创建 cpu 配置集的位置是:

```text
Compute --> Cluster --> 选择一个 cluster --> CPU 配置集
```

新建一个配置集。

## 六、使用nat网络

NAT 网络定义存放在 /etc/libvirt/qemu/networks/。

### 1、创建NAT网络配置文件

/etc/libvirt/qemu/networks/nat.xml，内容如下（网段为示例，按需调整）：

```xml
<network>
        <name>nat</name>
        <uuid>b09d09a8-ebbd-476d-9045-e66012c9e83d</uuid>
        <forward mode='nat'/>
        <bridge name='natbr0' stp='on' delay='0' />
        <mac address='52:54:00:9D:82:DE'/>
        <ip address='192.168.100.1' netmask='255.255.255.0'>
            <dhcp>
                <range start='192.168.100.2' end='192.168.100.250' />
            </dhcp>
        </ip>
    </network>
```

### 2、通过libvirt/virsh创建NAT网络

virsh 连接 qemu:///system 需要 SASL 认证，用户名 vdsm@ovirt，密码存放在 /etc/pki/vdsm/keys/libvirt_password（oVirt 安装时的默认值为 shibboleth）：

```text
[root@ovirthost01 ~]# cat /etc/pki/vdsm/keys/libvirt_password
shibboleth

[root@ovirthost01 ~]# virsh

Welcome to virsh, the virtualization interactive terminal.

Type:  'help' for help with commands
       'quit' to quit

virsh # connect qemu:///system
Please enter your authentication name: vdsm@ovirt
    Please enter your password: shibboleth

virsh # net-list
 Name                 State      Autostart     Persistent
----------------------------------------------------------
 ;vdsmdummy;          active     no            no
 vdsm-ovirtmgmt       active     yes           yes

virsh # net-define /etc/libvirt/qemu/networks/nat.xml
Network nat defined from /etc/libvirt/qemu/networks/nat.xml

virsh # net-autostart nat
Network nat marked as autostarted

virsh # net-start nat
Network nat started

virsh # net-list --all
 Name                 State      Autostart     Persistent
----------------------------------------------------------
 ;vdsmdummy;          active     no            no
 nat                  active     yes           yes
 vdsm-ovirtmgmt       active     yes           yes
```

以上操作将创建nat功能的网桥，如下：

```text
[root@ovirthost01 ~]# brctl show
bridge name     bridge id               STP enabled     interfaces
;vdsmdummy;             8000.000000000000       no
natbr0          8000.5254009d82de       yes             natbr0-nic
ovirtmgmt               8000.b083fea27fed       no              p4p1
```

### 3、安装vdsm-hook-extnet

```bash
yum install -y vdsm-hook-extnet
```

> 注：此处将下载extnet的hooks文件并存放到以下两目录

```text
[root@ovirthost01 ~]# ll /usr/libexec/vdsm/hooks/before_device_create
total 4
-rwxr-xr-x. 1 root root 1925 Jun  5 01:47 50_extnet
[root@ovirthost01 ~]# ll /usr/libexec/vdsm/hooks/before_nic_hotplug
total 4
-rwxr-xr-x. 1 root root 1925 Jun  5 01:47 50_extnet
```

### 4、添加自定义设备属性extnet

```bash
engine-config -s CustomDeviceProperties='{type=interface;prop={extnet=^[a-zA-Z0-9_ ---]+$}}'
```

```text
Please select a version:
1. 3.0
2. 3.1
3. 3.2
4. 3.3
5. 3.4
6. 3.5
6
```

```bash
engine-config -g CustomDeviceProperties
```

```text
CustomDeviceProperties:  version: 3.0
CustomDeviceProperties:  version: 3.1
CustomDeviceProperties:  version: 3.2
CustomDeviceProperties:  version: 3.3
CustomDeviceProperties: {type=interface;prop={SecurityGroups=^(?:(?:[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}, *)*[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}|)$}} version: 3.4
CustomDeviceProperties: {type=interface;prop={extnet=^[a-zA-Z0-9_ ---]+$}} version: 3.5
```

```bash
systemctl restart ovirt-engine
```

## 七、ovirt-shell

参考 [RHV 4.1 RHEVM Shell Guide](https://access.redhat.com/documentation/en-us/red_hat_virtualization/4.1/html/rhevm_shell_guide/chap-using_the_cli)。

以下是旧版 CLI 的使用记录，接口和工具以对应版本的 [oVirt 文档](https://www.ovirt.org/documentation/) 为准。

### 1、安装与配置

```bash
yum -y install ovirt-engine-cli
pip install ovirt-shell

vim .ovirtshellrc
```

```text
[cli]
autoconnect = True
autopage = True
[ovirt-shell]
username = admin@internal
renew_session = False
timeout = -1
extended_prompt = False
url = https://ENGINE_HOST/ovirt-engine/api
insecure = True
kerberos = False
filter = False
session_timeout = None
ca_file = /etc/pki/ovirt-engine/ca.pem
dont_validate_cert_chain = False
key_file = None
password = <PASSWORD>
cert_file = None
```

### 2、常用命令

连接与帮助：

```bash
ovirt-shell -E 'help'

ovirt-shell -c -l "https://ENGINE_HOST/ovirt-engine/api" -P 443 -u admin@internal -I
```

列出资源：

```text
list vms
list vms --show-all

# 使用过滤查询列出资源
list vms --query "name=centos*"
list vms --kwargs "memory=1073741824"

# 列出子资源
list disks --vm-identifier nfs_desktop
list nics --vm-identifier demo
list disks --vm-identifier nfs_desktop --kwargs "name=Disk 3"
list vms --kwargs "usb-enabled=True"
```

查看资源详细信息：

```text
show vm centos7
show vm --name nfs_desktop
show vm --id f4a51ae1-4f31-45ee-ab6d-d5965e3bcf71

# 查看子资源详细信息
show nic nic1 --vm-identifier demo
```

添加资源：

```text
add vm --name demo2 --template-name iscsi_desktop_tmpl --cluster-name Default_iscsi
add datacenter --name mydc --storage_type nfs --version-major 3 --version-minor 1

# 添加子资源
add nic --vm-identifier demo2 --network-name engine --name mynic
```

移除资源：

```text
remove vm aa

# 移除子资源
remove disk "Disk 1" --vm-identifier demo2
```

更新资源：

```text
update vm iscsi_desktop --description iscsi_desktop_desc
update vm iscsi_desktop --display-monitors 2 --description test1

# 更新子资源
update nic nic1 --vm-identifier demo --interface virtio
```

动作与控制台：

```text
action vm demo start --vm-display-type vnc --async true

# 把 nic 附加到主机
action nic bond0 attach --host-identifier grey-vdsa

console 'my_vm'
console '7dff8517-7007-42cd-9cf7-b7a13a9d96b7'

action vm centos7 stop
```

创建数据中心、集群并添加主机：

```text
add datacenter --name test --comment "test" --description "test" --storage_type nfs --version-major 3 --version-minor 3

add cluster --data_center-name test --name test --comment "test"

list hosts --query "status=maintenance"
update host node-123 --cluster-name test
```

添加存储与 ISO：

```text
# add storagedomain --name test --storage-type nfs --storage_format v3 --type data --host-name node-123 --storage-address NFS_HOST --storage-path /home/ovirt/nfs-test
add storagedomain --name test --datacenter-identifier test

add storagedomain --name iso --datacenter-identifier test
```

创建虚拟机并分配磁盘、网卡：

```text
add vm --name test --template-name Blank --cluster-name test

# 给虚拟机新分配一个磁盘
add disk --name test_disk --size 10737418240 --interface virtio
list disks --query "alias=test_disk" | grep id
add disk --id 4357a838-2a99-4a05-a0b9-be6ee6ec5eaa --vm-identifier test

# 给虚拟机新分配一个网卡
add nic --vm-identifier test --name test --network-name ovirtmgmt
```

启动虚拟机：

```text
# 先列出 ISO 域里可用的镜像
list files --storagedomain-identifier isoid
# 给虚拟机增加一个 CDROM 设备
add cdrom --vm-identifier test --file-id CentOS-6.5-x86_64-minimal.iso
# 启动虚拟机, 以 CDROM 作为启动设备
action vm test start --vm-stateless true --vm-os-boot "boot.dev=cdrom" --vm-display-type vnc
```

访问虚拟机：

```text
action vm test ticket --ticket-value "abc123"
show vm test | grep display-address
# 可以用 vnc 客户端打开 VM_HOST:5900 加上上面设置的临时密码来访问该虚拟机
```

脚本：

```text
# 脚本内容示例（~/script）
list vms
show vm test | grep status
list vms --query "name=test*" --show-all | grep status
list clusters
list datacenters
...
```

执行脚本：

```bash
# From linux shell
ovirt-shell -f ~/script
```

```text
# From ovirt shell
[oVirt shell (connected)]# file ~/script
```

### 3、sdk

```bash
yum -y install gcc libxml2-devel python-devel
yum -y install ovirt-engine-cli
# ovirtsdk4 来自 Python SDK 包
pip install ovirt-engine-sdk-python
```

```python
import logging
import ovirtsdk4 as sdk
import ovirtsdk4.types as types

logging.basicConfig(level=logging.DEBUG, filename='example.log')

connection = sdk.Connection(
    url='https://ENGINE_HOST/ovirt-engine/api',
    username='admin@internal',
    password='<PASSWORD>',
    ca_file='/etc/pki/ovirt-engine/ca.pem',
    debug=True,
    log=logging.getLogger(),
)
vms_service = connection.system_service().vms_service()
vms = vms_service.list()
for vm in vms:
  print("%s: %s" % (vm.name, vm.id))
connection.close()
```

用 curl 关闭虚拟机：

```bash
url="https://ENGINE_HOST/ovirt-engine/api"
user="admin@internal"
password="<PASSWORD>"
vmid="5e2bf5a7-3e59-47d8-9f86-472a3d51a06e"

curl -X POST \
--insecure \
--header "Accept: application/xml" \
--header "Content-type: application/xml" \
--user "${user}:${password}" \
-d "<action></action>" \
"${url}/vms/${vmid}/shutdown"
```

### 4、rest api

参考 [RHV 3.6 REST API Guide](https://access.redhat.com/documentation/zh-cn/red_hat_enterprise_virtualization/3.6/html/rest_api_guide/)、[RHV 4.0 REST API Guide](https://access.redhat.com/documentation/en-us/red_hat_virtualization/4.0/html-single/rest_api_guide/index)。

```bash
url="https://engine.example.com/ovirt-engine/api"
user="admin@internal"
password="<PASSWORD>"
curl \
--verbose \
--cacert /etc/pki/ovirt-engine/ca.pem \
--user "${user}:${password}" \
--request POST \
--header "Version: 4" \
--header "Content-Type: application/xml" \
--header "Accept: application/xml" \
--data '
<vm>
  <name>myvm</name>
  <template>
    <name>Blank</name>
  </template>
  <cluster>
    <name>mycluster</name>
  </cluster>
</vm>
' \
"${url}/vms"
```

迁移虚拟机（POST /ovirt-engine/api/vms/123/migrate）的请求体示例：

```xml
<action>
  <host id="2ab5e1da-b726-4274-bbf7-0a42b16a0fc3"/>
  <migration>
    <auto_converge>inherit</auto_converge>
    <bandwidth>
      <assignment_method>auto</assignment_method>
    </bandwidth>
    <compressed>inherit</compressed>
  </migration>
</action>
```

## 八、其他问题

### 1、The client is not authorized to request an authorization. It's required to access the system using FQDN.

在 /etc/ovirt-engine/engine.conf.d/11-setup-sso.conf 中配置 SSO_ALTERNATE_ENGINE_FQDNS，把访问用的别名加进去，然后重启服务：

```bash
systemctl restart ovirt-engine.service
```

### 2、跨域

```bash
ssh root@[ENGINE_FQDN] # log as `root` user in the oVirt engine machine
# engine-config -s CORSSupport=true # to turn on the CORS support for REST API
# engine-config -s CORSAllowDefaultOrigins=true # to allow CORS for all configured hosts
# systemctl restart ovirt-engine # to take effect
engine-config -s CORSAllowedOrigins=*
engine-config -s CORSSupport=true
engine-config -l |grep CORS
engine-config -g CORSAllowedOrigins
```

### 3、迁移bug

> 迁移时，未完全开始就迁移，虚拟机状态可能会一直是migrate to，正常应该为Powering Up到Up

### 4、v2v

```bash
yum -y install virt-v2v

virsh list --all
```

virsh 认证同上：vdsm@ovirt / shibboleth。虚拟机需要关机。转换并导出到导出域（需要保证虚拟机是正常的）：

```bash
virt-v2v -i libvirt -o rhev -os EXPORT_HOST:/ovirt_export --network ovirtmgmt v2v_test
```

然后在导入域中导入虚拟机。p2v 参考：

- [RHEL 6 V2V Guide：P2V migration](https://access.redhat.com/documentation/en-us/red_hat_enterprise_linux/6/html/v2v_guide/chap-v2v_guide-p2v_migration_converting_physical_machines_to_virtual_machines)
- [CSDN：v2v 记录](http://blog.csdn.net/lbwlh/article/details/51003595)

### 5、node 注册

```bash
vdsm-tool register --engine-fqdn IP_ADDRESS --check-fqdn false
```

### 6、创建用户

```bash
ovirt-aaa-jdbc-tool user add testuser
ovirt-aaa-jdbc-tool user password-reset testuser --password-valid-to="2025-01-01 00:00:00-0800"
```

## 九、ovirt virsh

virsh 连接 qemu:///system 时的 SASL 认证：用户名 vdsm@ovirt，密码为 /etc/pki/vdsm/keys/libvirt_password 中的值（默认 shibboleth）。完整交互示例见上文[使用nat网络](#六使用nat网络)一节。