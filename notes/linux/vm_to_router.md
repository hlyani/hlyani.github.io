# 虚拟机路由与网络转发

建议用两张虚拟网卡分别接入测试内网和上游网。在客户机里检查 `ip route`，确认默认网关是路由虚拟机的内网地址。能访问 IP 却不能访问域名时，单独核对 [DNS](dns.md)。

## 1、开启 ipv4 转发

```bash
echo 1 > /proc/sys/net/ipv4/ip_forward
```

## 2、配置 iptables

```bash
iptables -A FORWARD -o tun0 -i eth0 -s 192.168.0.0/24 -m conntrack --ctstate NEW -j ACCEPT

iptables -A FORWARD -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT

iptables -A POSTROUTING -t nat -o tun0 -j MASQUERADE
```

## 3、将 iptables 保存

```bash
iptables-save | tee /etc/iptables.sav
```

## 4、配置客户机网关

将测试内网中其他虚拟机的默认网关指向本路由虚拟机的内网地址即可使用。