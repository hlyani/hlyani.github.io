# Kubernetes 故障排查

按下表从现象进入排查。命令只读取信息，分享事件和日志前请隐藏环境变量、内部地址、请求头和个人数据。

| 看到的现象 | 先查什么 |
| --- | --- |
| [Pending](#pending) | 事件中的 FailedScheduling 和卷绑定状态 |
| [ImagePullBackOff](#imagepullbackoff) | 拉取镜像时的第一条错误 |
| [CrashLoopBackOff](#crashloopbackoff) | 上次退出原因与上一轮日志 |
| [OOMKilled](#oomkilled) | 容器内存上限、峰值和节点压力 |
| [Running 但未就绪](#running-但未就绪) | 就绪探针和服务端点 |
| [节点 NotReady](#节点-notready) | 节点状态、心跳和事件 |

## 准备查询环境

先确认集群和命名空间。把示例中的命名空间、Pod 和容器名换成现场值，在同一个终端里运行。

```bash
kubectl config current-context
ns=default
kubectl get pods -n "$ns" -o wide
```

从上面的列表选择出问题的 Pod。多容器场景下，先从 `Containers` 或 `Init Containers` 找到异常的容器，再设置 `container`。

```bash
pod=example-pod
kubectl describe pod "$pod" -n "$ns"
container=example-container
```

## Pending

如果 `NODE` 为空，先看 `Events` 中的 `FailedScheduling`。已经分配节点时，转查镜像、卷挂载或初始化容器。首次查询先[设置命名空间和 Pod 变量](#准备查询环境)。

```bash
kubectl get pvc -n "$ns"
kubectl get events -n "$ns" --field-selector "involvedObject.name=$pod" --sort-by=.metadata.creationTimestamp
```

- `Insufficient cpu` 或 `Insufficient memory` 表示资源请求无法满足。对照节点可分配量和已分配的 requests，实时用量低也可能无法调度。
- `untolerated taint` 或亲和性不匹配时，核实工作负载应落在哪组节点，避免直接放宽全局规则。
- `unbound immediate PersistentVolumeClaims` 出现时，检查 PVC 事件、StorageClass 和存储供给。延迟绑定的卷还需结合 Pod 的调度事件判断。

**恢复标志**是出现节点名和调度成功事件，随后进入拉取镜像或启动容器阶段。

## ImagePullBackOff

`ErrImagePull` 通常先出现，`ImagePullBackOff` 表示拉取失败后正在退避重试。回看 `describe pod` 的 `Failed` 消息，先确认实际使用的镜像地址。首次查询先[设置命名空间和 Pod 变量](#准备查询环境)。

```bash
kubectl get pod "$pod" -n "$ns" -o jsonpath='{range .spec.containers[*]}{.name}{"\t"}{.image}{"\n"}{end}'
```

| 事件片段 | 对应检查 |
| --- | --- |
| `manifest unknown`、`not found` | 仓库路径、标签、摘要及节点架构 |
| `unauthorized`、`denied` | 项目拉取权限、同命名空间的 imagePullSecrets 和服务账号 |
| `x509: certificate signed by unknown authority` | 节点容器运行时信任的仓库证书链，参见 [containerd](containerd.md) |
| `no such host`、`i/o timeout` | 出问题节点到仓库的 DNS、路由和代理，和正常节点对比 |

修正工作负载或仓库配置后，观察新事件中是否有 `Pulled`、`Created` 和 `Started`。不要用关闭证书校验来代替修复信任链。

## CrashLoopBackOff

容器不断退出，当前实例可能还没有新日志。先保存上一次运行的日志和终止信息，避免重建 Pod 后丢失现场。首次查询先[设置命名空间和 Pod 变量](#准备查询环境)。

```bash
kubectl logs "$pod" -n "$ns" -c "$container" --previous --tail=100
kubectl logs "$pod" -n "$ns" -c "$container" --tail=100
```

若没有上一次实例，`--previous` 会报错，直接看当前日志和事件。若为 `Completed`，检查运行的是常驻服务还是一次性任务。若事件反复出现 `Liveness probe failed` 和 `Killing`，把探针失败时间与服务实际启动耗时对齐。若退出原因是 `OOMKilled`，继续看下一节。

**恢复标志**是重启计数停止增长，应用通过就绪探针且能够正常响应。

## OOMKilled

先核对 `Last State` 中的 `Reason`。退出码 137 本身不足以确认内存溢出。下面的第一条命令按容器列出上一次终止原因和退出码，第二条依赖集群提供资源指标。首次查询先[设置命名空间和 Pod 变量](#准备查询环境)。

```bash
kubectl get pod "$pod" -n "$ns" -o jsonpath='{range .status.containerStatuses[*]}{.name}{"\t"}{.lastState.terminated.reason}{"\t"}{.lastState.terminated.exitCode}{"\n"}{end}'
kubectl top pod "$pod" -n "$ns" --containers
```

1. 对照异常容器的 `Limits` 与 `Requests`。重启后的即时用量不能代表退出前峰值。
2. 在[监控](../linux/prometheus.md)中对齐重启时间、内存曲线、并发请求和批任务大小。区分一次性峰值与持续增长。
3. 检查节点的 `MemoryPressure` 和驱逐事件，区分节点压力与单容器超限。先在测试负载下验证应用调整或资源配置。

在相近负载下复查内存峰值、重启计数与接口延迟。历史的 `Last State` 可以保留，重点看是否再次出现异常。

## Running 但未就绪

`Running` 和 `Ready` 表达不同状态。若 `READY` 为 `0/1`，先对照探针路径、协议、端口和依赖服务。就绪探针失败会影响流量接入，单独失败通常不会重启容器。首次查询先[设置命名空间和 Pod 变量](#准备查询环境)。

```bash
service=example-service
kubectl describe service "$service" -n "$ns"
kubectl get endpointslices -n "$ns" -l "kubernetes.io/service-name=$service" -o wide
```

对比 Service 的 selector、Pod 标签、targetPort 与实际监听端口。恢复后检查目标端点是否就绪，并通过原入口复测。需要独立验证路由时参见[网关测试应用](gateway_demo.md)。

## 节点 NotReady

```bash
kubectl get nodes -o wide
node=example-node
kubectl describe node "$node"
```

先看 `Conditions` 的更新时间。`Ready=Unknown` 时核对心跳和控制平面连通性，`Ready=False` 时阅读对应的 Reason 和 Message。若有 `DiskPressure`，先看[磁盘空间与 inode](docker.md#40磁盘空间不足)，再检查 kubelet 与运行时的日志。恢复后确认 `Ready=True`，同节点工作负载能够重新就绪。

进一步阅读 [Pod 调试](https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/)、[镜像拉取](https://kubernetes.io/docs/concepts/containers/images/)、[容器内存限制](https://kubernetes.io/docs/tasks/configure-pod-container/assign-memory-resource/) 和 [集群排查](https://kubernetes.io/docs/tasks/debug/debug-cluster/)。
