# 网卡绑定与链路聚合

用 `cat /proc/net/bonding/bond0` 查看实际模式、活动成员和链路状态。主备模式关注故障切换，802.3ad 还要核对交换机聚合组与 LACP 协商结果。绑定之上再做网桥见 [Linux 网桥配置](net_bridge.md)。

> mode=0 (balance-rr)
> mode=1 (active-backup)
> mode=2 (balance-xor)
> mode=3 (broadcast)
> mode=4 (802.3ad) lacp
> mode=5 (balance-tlb)
> mode=6 (balance-alb)

## 一、bond 配置

### 1、netplan 网卡 bond 配置

`/etc/netplan/00-installer-config.yaml`

```yaml
network:
  ethernets:
    enp65s0f0:
      addresses: []
    enp65s0f1:
      addresses: []
  bonds:
    eth0:
      addresses: [192.168.0.61/24]
      routes:
        - to: default
          via: 192.168.0.1
      nameservers:
        addresses: [114.114.114.114]
      interfaces:
        - enp65s0f0
        - enp65s0f1
      parameters:
        mode: 802.3ad
        mii-monitor-interval: 100
        lacp-rate: fast
        transmit-hash-policy: layer3+4
```

旧版 netplan 用 `gateway4: 192.168.0.1`，该键已弃用，新版改用上面的 `routes` 写法。

### 2、交换机配置

华为 VRP 示例（Eth-Trunk 的 LACP 模式为 `lacp-static`）：

```text
sys
display current-configuration

interface GigabitEthernet 0/0/3
undo port link-type
undo port default vlan

interface GigabitEthernet 0/0/4
undo port link-type
undo port default vlan

interface Eth-Trunk 1
mode lacp-static
port link-type access
port default vlan 20
max active-linknumber 2

interface GigabitEthernet 0/0/3
eth-trunk 1
lacp priority 100

interface GigabitEthernet 0/0/4
eth-trunk 1
lacp priority 100

display trunkmembership eth-trunk 1
display eth-trunk 1
```

### 3、查看 bond 网卡

```bash
cat /proc/net/bonding/eth0
```

## 二、其他

### 1、centos 网卡绑定

`/etc/sysconfig/network-scripts/ifcfg-eth0`

```text
TYPE=Ethernet
BOOTPROTO=none
NAME=eth0
DEVICE=eth0
ONBOOT=yes
MASTER=bond0
SLAVE=yes
```

`/etc/sysconfig/network-scripts/ifcfg-eth1`

```text
TYPE=Ethernet
BOOTPROTO=none
NAME=eth1
DEVICE=eth1
ONBOOT=yes
MASTER=bond0
SLAVE=yes
```

`/etc/sysconfig/network-scripts/ifcfg-bond0`

```text
TYPE=Bond
BOOTPROTO=none
NAME=bond0
DEVICE=bond0
ONBOOT=yes
BONDING_MASTER=yes
BONDING_OPTS="mode=1 miimon=100"
IPADDR=10.10.10.12
NETMASK=255.255.255.0
GATEWAY=10.10.10.1
DNS1=114.114.114.114
```

```bash
systemctl restart network
```

> 其他方式（旧式 modprobe 配置，CentOS 7 推荐直接用上面的 BONDING_OPTS）：
>
> 配置 bond0 绑定模式，创建 /etc/modprobe.d/bonding.conf，加入以下内容：
>
> ```text
> alias bond0 bonding
> options bond0 miimon=100 mode=1
> ```
>
> 载入 bonding 模块，重启 network 服务：
>
> ```bash
> modprobe bonding
> systemctl restart network
> ```

### 2、ubuntu 网卡绑定

netplan 方式见上文「一、1」。以下为旧式 ifenslave 方式（地址为占位符）：

```bash
apt-get install ifenslave

vim /etc/modules
# 加一行 bonding
```

`/etc/network/interfaces`：

```text
source /etc/network/interfaces.d/*

# The loopback network interface
auto lo
iface lo inet loopback

# The primary network interface
auto enp2s0f0
iface enp2s0f0 inet manual
bond-master bond0

auto enp2s0f1
iface enp2s0f1 inet manual
bond-master bond0

auto bond0
iface bond0 inet static
        address <bond0-ip>
        netmask 255.255.255.0
        network <网段地址>
        broadcast <广播地址>
        gateway <网关IP>
        dns-nameservers 61.139.2.69
        bond-mode 4
        bond-miimon 100
        bond-lacp-rate 1
        bond-slaves enp2s0f0 enp2s0f1
```

另一台主机的混合配置示例（普通口与绑定共存，地址为占位符）：

```text
auto lo
iface lo inet loopback

# The primary network interface
#auto p1p1
#iface p1p1 inet manual

auto p1p2
iface p1p2 inet manual

#auto em1
#iface em1 inet manual
#up ip link set $IFACE promisc on
#down ip link set $IFACE promisc off
#mtu 9000

auto p1p1
iface p1p1 inet static
up ip link set $IFACE promisc on
#post-up ifenslave bond0 p1p1 p1p2
down ip link set $IFACE promisc off
#post-down ifenslave -d bond0 p1p1 p1p2
address <本机IP>
netmask 255.255.255.0
gateway <网关IP>
dns-nameservers 61.139.2.69
```