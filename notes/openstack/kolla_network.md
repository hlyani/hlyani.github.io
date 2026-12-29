# Kolla 网络规划

先用 `ip -br link` 和 `ip -br addr` 记录各节点的接口名称、链路状态和地址。下表是两种部署的对照，每列独立使用。bond 编号只在对应环境内有意义。

| 用途 | 三网卡示例 | 四组 bond 示例 | 核对项 |
| --- | --- | --- | --- |
| 内部管理和 API | em1 | bond0 | 管理地址互通，内部 VIP 在同一网段 |
| 对外 API | em2 | bond1 | 外部 VIP 所在网段与客户端路由一致 |
| Neutron 外部网络 | em3 | bond2 | 示例使用专用上联，链路启用，接口不承载宿主管理地址 |
| 存储与隧道 | 复用 em1 | bond3 | 分离后要显式设置相应接口，检查 MTU |

## 三网卡对应的 globals.yml

```yaml
kolla_internal_vip_address: "192.0.2.10"
kolla_external_vip_address: "198.51.100.10"
network_interface: "em1"
kolla_external_vip_interface: "em2"
#api_interface: "{{ network_interface }}"
#storage_interface: "{{ network_interface }}"
#cluster_interface: "{{ network_interface }}"
#tunnel_interface: "{{ network_interface }}"
#dns_interface: "{{ network_interface }}"
neutron_external_interface: "em3"
```

注释行只是原环境的默认值示意。示例 VIP 使用文档保留地址（192.0.2.0/24、198.51.100.0/24），部署时替换为实际预留地址。使用独立存储网时，分别核对 `storage_interface`、`cluster_interface` 和 `tunnel_interface`。内部和外部 VIP 必须预留，不能与节点地址或 DHCP 池冲突。

## 切换前检查

用 `ip route get 管理端地址` 查回程接口。若管理连接经过计划交给 Neutron 的接口，先调整网络规划，避免远程操作中断。接口映射核实后回到[Kolla 部署流程](kolla_deploy.md)。

[Kolla Ansible 网络接口说明](https://docs.openstack.org/kolla-ansible/latest/reference/networking/neutron.html)
