# Linux 网桥配置

先用 `bridge link` 确认哪些接口已经加入网桥。宿主机需要通过网桥联网时，管理地址及默认路由一般配置在桥接口上。操作前保留带外控制台，防止迁移地址时断开连接。命名空间互联见 [netns](netns.md)，多网卡绑定见 [网卡绑定与链路聚合](nic_bond.md)。

## 一、CentOS

适用于 CentOS 7 的 network-scripts；CentOS 8+/RHEL 8+ 建议改用 NetworkManager（nmcli）。

### 1、安装网桥相关依赖

```bash
yum -y install tunctl bridge-utils
```

### 2、创建网桥配置文件

```bash
cat <<EOF > /etc/sysconfig/network-scripts/ifcfg-br0
TYPE=Bridge
DEVICE=br0
ONBOOT=yes
BOOTPROTO=static
IPADDR=192.168.0.10
NETMASK=255.255.255.0
GATEWAY=192.168.0.1
DNS1=114.114.114.114
EOF
```

### 3、修改原有网卡配置文件

```bash
cat <<EOF > /etc/sysconfig/network-scripts/ifcfg-eth0
TYPE=Ethernet
DEVICE=eth0
ONBOOT=yes
BRIDGE=br0
EOF
```

### 4、重启网络

```bash
systemctl restart network
```

### 5、网桥显示

```bash
brctl show
```

## 二、Ubuntu

### 1、安装依赖

```bash
apt -y install tunctl bridge-utils
```

### 2、配置

`vim /etc/netplan/00-installer-config.yaml`

```yaml
# This is the network config written by 'subiquity'
network:
  ethernets:
    eno1:
      dhcp4: no
      dhcp6: no
      #      addresses:
      #      - 192.168.0.241/24
      #      gateway4: 192.168.0.1
      #      nameservers:
      #        addresses:
      #        - 114.114.114.114
    eno2:
      dhcp4: no
      dhcp6: no
  version: 2
  bridges:
    br0:
      interfaces: [eno1]
      addresses: [192.168.0.241/24]
      routes:
        - to: default
          via: 192.168.0.1
      nameservers:
        addresses: [114.114.114.114]
```

旧版 netplan 用 `gateway4: 192.168.0.1`，该键已弃用，新版改用上面的 `routes` 写法。

### 3、应用

```bash
netplan apply
```

### 4、查看状态

```bash
networkctl status br0
```