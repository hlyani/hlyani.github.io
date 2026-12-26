# Cinder 残留卷排查与清理

实例删除后卷仍存在，可能是创建时选择了保留数据盘。先确认所属项目、卷 ID、数据保留要求和备份状态。下列命令只查询资源，尖括号部分换成实际 ID。

```text
openstack volume show <卷ID>
openstack server show <实例ID>
openstack volume snapshot list --volume <卷ID>
```

## 按卷状态判断

| 现象 | 下一步 |
| --- | --- |
| `in-use` 且 `attachments` 中的实例存在 | 在实例内确认挂载和业务占用，由业务方停止写入并正常卸载，再按云平台流程分离 |
| 实例查不到但卷仍有关联 | 排除项目或权限不一致，再核对 Nova、Cinder 和后端映射，记录关联 ID 交管理员处理 |
| `available` 且无挂载 | 核对快照、备份和保留策略。确认可以销毁后，按卷 ID 在项目控制台删除，再复查卷列表 |
| 长时间处于过渡状态 | 保存请求 ID 和事件时间，查看服务日志及后端任务，不重复提交删除 |

旧客户端的 `cinder reset-state` 只会改管理状态，无法证明实际 I/O 已停止。不要把强制修改状态当成正常卸载步骤。更多案例见[OpenStack 故障记录](openstack_faq.md)。
