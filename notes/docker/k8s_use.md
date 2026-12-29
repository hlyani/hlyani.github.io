# kubectl 常用命令与集群排障

先用 `kubectl config current-context` 确认目标集群。查不到资源时核对命名空间和当前身份的权限。[常用命令](#三常用命令)和[Pod 故障排查](k8s_troubleshooting.md)可直接跳转。创建对象前可用 `kubectl diff -f 文件名` 预览变更，注意输出可能包含敏感字段。

## 一、常用操作

### 1、探针

```yaml
livenessProbe:
  exec:
    command: ["cat", "/app/index.html"]
  # tcpSocket:
  #   port: http
  initialDelaySeconds: 30
  timeoutSeconds: 5
  failureThreshold: 6
readinessProbe:
  exec:
    command: ["cat", "/app/index.html"]
  # tcpSocket:
  #   port: http
  initialDelaySeconds: 5
  timeoutSeconds: 3
  periodSeconds: 5
```

### 2、亲和性、标签

* In: label的值在某个列表中
* NotIn：label的值不在某个列表中
* Exists：某个label存在
* DoesNotExist：某个label不存在
* Gt：label的值大于某个值（按整数比较，values 只能包含一个整数）
* Lt：label的值小于某个值（按整数比较，values 只能包含一个整数）

> 如果nodeAffinity中nodeSelectorTerms有多个选项，节点满足任何一个条件即可；
>
> 如果matchExpressions有多个选项，则节点必须同时满足这些选项才能运行pod 。

#### 1.节点亲和性/反亲和性

节点没有独立的反亲和字段，节点反亲和用 NotIn/DoesNotExist 操作符表达。

```text
nodeAffinity:                                        节点亲和性
    requiredDuringSchedulingIgnoredDuringExecution:  硬亲和性，必须部署在指定的节点上，或必须不部署在指定节点上
    preferredDuringSchedulingIgnoredDuringExecution: 软亲和性，尽量部署在满足条件的节点上，或者尽量不部署在被匹配的节点上
```

#### 2.Pod亲和性/反亲和性

```text
podAffinity:                                      Pod 亲和性
podAntiAffinity:                                  Pod 反亲和性
    requiredDuringSchedulingIgnoredDuringExecution:   将a应用和b应用部署在一起，或不部署在一起
        labelSelector
        	matchExpressions
        	matchLabels
    	namespaceSelector
    	namespaces
    	topologyKey
    preferredDuringSchedulingIgnoredDuringExecution:  尽量将a应用和b应用部署在一起，或不部署在一起
		podAffinityTerm
		weight                                         1-100
```

```yaml
affinity:
  podAntiAffinity:
    preferredDuringSchedulingIgnoredDuringExecution:
    - weight: 1
      podAffinityTerm:
        labelSelector:
          matchExpressions:
          - key: aaa
            operator: In
            values:
              - aaa
        topologyKey: "kubernetes.io/hostname"
```

```yaml
affinity:
  podAntiAffinity:
    requiredDuringSchedulingIgnoredDuringExecution:
      - labelSelector:
          matchExpressions:
          - key: aaa
            operator: In
            values:
              - bbb
        topologyKey: kubernetes.io/hostname
```

#### 3.亲和性

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx
spec:
  affinity:
    nodeAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:       # 必须满足
        nodeSelectorTerms:
        - matchExpressions:
          - key: disktype                                   # 标签 disktype
            operator: In                                    # 等于
            values:
            - ssd                                           # ssd
      preferredDuringSchedulingIgnoredDuringExecution:      # 尽量满足
      - weight: 1
        preference:
          matchExpressions:
          - key: processor                                  # labels key  
            operator: In                                    # 等于
            values:
            - gpu                                           # gpu
  containers:
  - name: nginx
    image: nginx
    imagePullPolicy: IfNotPresent
```

```yaml
spec:
  affinity:
    podAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
      - labelSelector:
          matchExpressions:
          - key: meme
            operator: In
            values:
            - bus  
        namespaces:              # namespaces 为空列表且 namespaceSelector 为 null 时，仅匹配 Pod 自身命名空间
          - kube-system
        topologyKey: kubernetes.io/hostname
```

#### 4.反亲和性

```yaml
spec:
  affinity:
    podAntiAffinity:                                      # 就这里加 Anti
      requiredDuringSchedulingIgnoredDuringExecution:
      - labelSelector:
          matchExpressions:
          - key: meme
            operator: In
            values:
            - bus  
        topologyKey: kubernetes.io/hostname
```

#### 5.示例

```yaml
spec:
    template:
        metadata:
          labels:
            ddp: worker
    spec:
      affinity:
          podAntiAffinity:
            requiredDuringSchedulingIgnoredDuringExecution:
            - labelSelector:
                matchExpressions:
                - key: ddp
                  operator: In
                  values:
                  - worker
              topologyKey: kubernetes.io/hostname
```

查看标签

```bash
kubectl get no --show-labels
kubectl get no -l testtag=error
kubectl get pods -l time=2019 --show-labels
```

设置标签

```bash
kubectl label nodes node2 node-role.kubernetes.io/worker=
kubectl label no node3 testtag=error
kubectl label no node1 testtag=node1
kubectl label node node2 role=worker
```

```bash
kubectl label no node1 disktype=ssd
```

```yaml
spec:
  nodeSelector:
    disktype: ssd
```

```yaml
spec:
    nodeSelector:
        kubernetes.io/hostname: master.cluster.k8s
```

```yaml
spec:
  affinity:
    nodeAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
        labelSelector:
        - matchExpressions:
          - key: testtag
            operator: In
            values:
            - node1
            - node2 
```

删除标签

```bash
kubectl label no node3 testtag-
```

### 3、集群资源查询

```bash
kubectl top nodes
kubectl top pods -A
```

```bash
kubectl describe node <NODE_NAME>
```

> Capacity（容量）: 指的是节点上理论上的最大资源量，即节点上未做任何预留，全部可用于运行Pods的最大资源总量。这通常反映了硬件的极限或管理员设定的上限。

> Allocatable（可分配）: 则是指在考虑了系统预留（system reserve）、kubelet预留以及其他系统组件（如kube-proxy、runtime等）所需资源后，真正可用于运行用户Pods的资源量。它是Kubernetes在调度Pod时实际参考的可用资源量，确保系统组件能够正常运行，防止资源被完全耗尽而导致节点不稳定。

> requests关注的是保障容器的最低资源需求，而limits则用来限制容器资源使用的上限

> 内存使用超出限制时可能会被Kubernetes OOM Killer（Out Of Memory killer）终止

> m 千分之一 毫核

```bash
kubectl proxy
```

```text
http://127.0.0.1:8001/apis/metrics.k8s.io/v1beta1/nodes
http://127.0.0.1:8001/apis/metrics.k8s.io/v1beta1/nodes/<node-name>
http://127.0.0.1:8001/apis/metrics.k8s.io/v1beta1/pods
http://127.0.0.1:8001/apis/metrics.k8s.io/v1beta1/namespaces/<namespace-name>/pods/<pod-name>
```

```bash
kubectl get --raw /apis/metrics.k8s.io/v1beta1/nodes
kubectl get --raw /apis/metrics.k8s.io/v1beta1/pods
kubectl get --raw /apis/metrics.k8s.io/v1beta1/nodes/<node-name>
kubectl get --raw /apis/metrics.k8s.io/v1beta1/namespaces/<namespace-name>/pods/<pod-name>
```

### 4、命名空间相关

#### 1.创建、切换命名空间

```bash
kubectl get ns
kubectl create namespace my-namespace
kubectl config set-context $(kubectl config current-context) --namespace=<insert-namespace-name-here>
kubectl config set-context kubernetes-admin@cluster.local --namespace=kube-system
kubectl config view | grep namespace:
```

也可用 kubectx/kubens 切换，见 [上下文、命名空间与节点调试](k8s_advance.md)。

#### 2.namespace 一直 Terminating

先看 `kubectl get ns test -o yaml` 的 `status.conditions`，常见原因是残留资源或不可用的 APIService。确认无法常规清理时才强制移除 finalizers，否则可能留下孤儿资源。

```bash
kubectl delete ns test
kubectl edit ns test   # 最后手段：删除 spec.finalizers 中的 kubernetes
```

#### 3.删除命名空间所有内容

```bash
kubectl delete pods --all -n test
```

```bash
kubectl api-resources --verbs=list --namespaced -o name|xargs -I {} kubectl delete --all {} -n test
```

### 5、维护节点

#### 1.设置节点不可调度

```bash
kubectl cordon node2
```

#### 2.驱逐节点上的pod

```bash
kubectl drain node2 --delete-emptydir-data --ignore-daemonsets --force
```

#### 3.维护结束

```bash
kubectl uncordon node2
```

#### 4.删除节点

```bash
kubectl cordon node2
kubectl drain node2 --delete-emptydir-data --ignore-daemonsets --force
kubectl delete node node2
```

> --delete-emptydir-data  即使pod使用了emptyDir也删除（1.20 起替代旧参数 --delete-local-data）
> --ignore-daemonsets  忽略deamonset控制器的pod，如果不忽略，deamonset控制器控制的pod被删除后可能马上又在此节点上启动起来,会成为死循环；
> --force  不加force参数只会删除该NODE上由ReplicationController, ReplicaSet, DaemonSet,StatefulSet or Job创建的Pod，加了后还会删除'裸奔的pod'(没有绑定到任何replication controller)

#### 5.重新加入

```bash
# 控制面节点
kubeadm token create --print-join-command
# 新节点，参数以上一条命令的输出为准
kubeadm join <API_SERVER_IP>:6443 --token "${KUBEADM_TOKEN:?请提供入群令牌}" --discovery-token-ca-cert-hash sha256:<CA_CERT_SHA256>
```

### 6、annotation

修改annotation

```bash
kubectl annotate --overwrite pod test action=StopContainer
```

### 7、污点与容忍度

> 污点（Taint），排斥一类特定的Pod。
>
> 容忍度（Toleration），允许调度器调度带有对应污点的Pod，应用于Pod上。

* NoExecute

  这会影响已在节点上运行的 Pod，具体影响如下：

  * 如果 Pod 不能容忍这类污点，会马上被驱逐。
  * 如果 Pod 能够容忍这类污点，但是在容忍度定义中没有指定 tolerationSeconds， 则 Pod 还会一直在这个节点上运行。
  * 如果 Pod 能够容忍这类污点，而且指定了 `tolerationSeconds`， 则 Pod 还能在这个节点上继续运行这个指定的时间长度。 这段时间过去后，节点生命周期控制器从节点驱除这些 Pod。

* NoSchedule

  除非具有匹配的容忍度规约，否则新的 Pod 不会被调度到带有污点的节点上。 当前正在节点上运行的 Pod 不会被驱逐。

* PreferNoSchedule

  控制平面将尝试避免将不能容忍污点的 Pod 调度到带有污点的节点上，但不能保证完全避免。

```bash
kubectl taint nodes node1 key1=value1:NoExecute --overwrite
```

```yaml
tolerations:
- key: "key1"
  operator: "Equal"
  value: "value1"
  effect: "NoExecute"
  tolerationSeconds: 6000
```

> operator的默认值是Equal
>
> 其他值：Exists
>
> tolerationSeconds是当pod需要被驱逐时，可以继续在node上运行的时间，可选参数。

删除

```bash
kubectl taint nodes node1 key1=value1:NoExecute-
```

> 允许在污点上调度

```yaml
tolerations:
- key: "CriticalAddonsOnly"
  operator: "Exists"
- operator: "Exists"
  effect: "NoSchedule"
- operator: "Exists"
  effect: "NoExecute"
```

### 8、HostPath

| **挂载模式**          | **描述**                                                     |
| --------------------- | ------------------------------------------------------------ |
| **DirectoryOrCreate** | 如果在给定路径上什么都不存在，将根据需要创建空目录，权限设置为0755，与Kubelet具有相同的组和属主信息。 |
| **Directory**         | 在给定路径上必须存在目录。                                   |
| **FileOrCreate**      | 如果在给定路径上什么都不存在，那么将在给定路径根据需要创建空文件，权限设置为0644，具有与Kubelet相同的组和所有权。 |
| **File**              | 在给定路径上必须存在文件。                                   |

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: test
spec:
  containers:
  - image: nginx:1.7.9
    name: test
    volumeMounts:
    - mountPath: /test
      name: test-volume
  volumes:
  - name: test-volume
    hostPath:
      path: /data
      type: DirectoryOrCreate
```

```yaml
apiVersion: v1
kind: PersistentVolume
metadata:
  name: task-pv-volume
  labels:
    type: local
spec:
  capacity:
    storage: 10Gi
  accessModes:
    - ReadWriteOnce
  hostPath:
    path: "/data"
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: hostpath
spec:
  accessModes:
  - ReadWriteOnce
  resources:
    requests:
      storage: 10Gi
```

### 9、Pod 如何访问 Kubernetes API

先判断程序是否需要调用 API。只运行 NGINX 或输出时间的任务可以关闭自动挂载凭据。需要读节点列表的任务，单独建立一个 ServiceAccount，参照 [节点只读授权](k8s_yaml.md#clusterrole) 和 [周期任务](k8s_yaml.md#cronjob)。

检查任务的 `serviceAccountName`、所在命名空间和绑定主体是否一致。`Forbidden` 时对照报错中的资源、动词和身份排查，避免把操作员的 kubeconfig 复制给 Pod。

### 10、日志轮转

容器日志的轮转由 kubelet 负责。命令行参数方式：

```bash
kubelet --container-log-max-size=50Mi --container-log-max-files=3
```

配置文件 `/var/lib/kubelet/config.yaml`（推荐）：

```yaml
containerLogMaxFiles: 3
containerLogMaxSize: 10Mi
```

> `log-driver`/`log-opts` 是 Docker daemon 的配置，不适用于 containerd CRI；kubelet 也没有 `--container-log-dir` 参数。

### 11、配置变化重启pod

下面是 Helm 模板片段，需要在对应 Chart 中用 `helm template` 渲染后检查，不能直接作为 Kubernetes 清单提交。

```text
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "app.fullname" . }}
  labels:
    {{- include "app.labels" . | nindent 4 }}
    app.kubernetes.io/component: app
spec:
  replicas: 1
  selector:
    matchLabels:
      {{- include "app.selectorLabels" . | nindent 6 }}
      app.kubernetes.io/component: app
  template:
    metadata:
      labels:
        {{- include "app.labels" . | nindent 8 }}
        app.kubernetes.io/component: app
      annotations:
        configHash: {{ include (print $.Template.BasePath "/config.yaml") . | sha256sum | quote }}
        # configHash: {{ .Values.sagflow.config | toYaml | sha256sum | quote }}
```

> $.Template.BasePath "/config.yaml" -> templates/configmap.yaml

### 12、会话粘滞

```yaml
spec:
  sessionAffinity: ClientIP
  sessionAffinityConfig:
    clientIP:
      timeoutSeconds: 3600  # 粘性时间为 1 小时
```

### 13、CronJob 没有按预期执行

在任务所在命名空间检查。`LAST SCHEDULE` 为空先看调度表达式、暂停标志和事件。已有 Job 时查 Job 和 Pod 的失败原因。

```bash
kubectl get cronjob,jobs
kubectl describe cronjob my-cronjob
kubectl get pods -l job-name=实际的Job名称
```

[清单与并发策略](k8s_yaml.md#cronjob) 中有可运行的时间输出示例。历史保留数为 `0` 时，相应的已结束 Job 不会保留。需要复盘时应先保存日志。

## 二、常用 Helm 源

仓库添加、索引更新、搜索以及私有 CA 的用法见 [Helm 仓库与安装](helm.md)。部署前核对集群上下文及命名空间。

## 三、常用命令

### 1.jsonpath

```bash
kubectl get deploy -l app.kubernetes.io/name=controller -o jsonpath={.items[0].status.availableReplicas}

kubectl get nodes -o jsonpath="{.items[0].status.addresses[0].address}"
```

### 2.强制删除容器

```bash
kubectl delete pod PODNAME --force --grace-period=0
```

```bash
helm uninstall --timeout 1s test & kubectl get po -o=name|grep test|xargs kubectl delete --grace-period=0 --force
```

### 3.从集群中导出配置

```bash
kubectl get daemonset -n kube-system kube-flannel-ds -o yaml > kube-system-kube-flannel-ds.yaml
```

### 4.测试 apiserver

```bash
curl -kv https://10.96.0.1:443/version
```

### 5.集群组件状态

```bash
kubectl get --raw='/readyz?verbose'
```

### 6.events

```bash
kubectl get events --sort-by=.metadata.creationTimestamp --field-selector=involvedObject.kind=Pod,involvedObject.name=<pod-name>
```

```bash
kubectl get events --sort-by=.metadata.creationTimestamp --field-selector=involvedObject.kind=Pod,involvedObject.name=nginx-deployment-7bc4686759-m7h4l
```

```bash
kubectl get events
kubectl get events --field-selector type=Warning
kubectl get events --sort-by=.metadata.creationTimestamp
kubectl get events --field-selector involvedObject.kind!=Pod
kubectl get events --field-selector involvedObject.kind=Node,involvedObject.name=<node_name>
kubectl get events --field-selector type!=Normal
```

### 7.http 访问apiserver

```bash
kubectl proxy --address=127.0.0.1 --port=8080
```

在同一主机的另一终端用 `curl -fsS http://127.0.0.1:8080/version` 验证。代理沿用当前 kubeconfig 权限，使用完毕后按 Ctrl+C 关闭。

### 8.logs

```bash
kubectl logs <pod_name>
kubectl logs --since=6h <pod_name>
kubectl logs --tail=50 <pod_name>
kubectl logs -f svc/<service_name> [-c <container_name>]
kubectl logs -f <pod_name>
kubectl logs -c <container_name> <pod_name>
kubectl logs <pod_name> > pod.log
kubectl logs --previous <pod_name>
```

### 9.port-forward

```bash
kubectl port-forward $POD_NAME 8080:8080 -n default
kubectl port-forward svc/test 8080:31000
```

### 10.其他命令

```bash
docker inspect 5c3af3101afb -f "{{.HostConfig.Memory}}"

docker stats --format 'table {{.CPUPerc}}\t{{.MemPerc}}' --no-stream d17 2>/dev/null | tail -1 | sed 's/ //g'| sed 's/%/,/g'
```

旧版 kubectl（约 1.17 及以前）支持 `--limits`/`--requests`：

```bash
kubectl run limit-test --image=busybox --limits "memory=100Mi" --command -- /bin/sh -c "while true; do sleep 2; done"

kubectl run limit-test --image=busybox --requests "cpu=50m" --command -- /bin/sh -c "while true; do sleep 2; done"
```

新版 kubectl 已移除这两个参数，改用 `--overrides`：

```bash
kubectl run limit-test --image=busybox \
  --overrides='{"spec":{"containers":[{"name":"limit-test","image":"busybox","command":["/bin/sh","-c","while true; do sleep 2; done"],"resources":{"limits":{"memory":"100Mi"},"requests":{"cpu":"50m"}}}]}}'
```

```bash
kubectl explain Pod.spec.volumes.hostPath
```

```bash
kubectl get pod test-pod -o jsonpath='{.spec.containers[*].resources.limits}'
```

```bash
kubectl expose pod httpbin --port 80
```

### 11.命令补全

```bash
kubectl completion bash
```

/root/.bashrc

```bash
source <(crictl completion bash)
source <(nerdctl completion bash)
source <(kubectl completion bash)
```

### 12.查看 gpu 使用情况

```bash
kubectl describe nodes | grep -E "Name:|nvidia.com/gpu"
```

```bash
kubectl get nodes -o custom-columns="NAME:.metadata.name,GPU_CAPACITY:.status.capacity.nvidia\.com/gpu,GPU_ALLOCATABLE:.status.allocatable.nvidia\.com/gpu"
```

> capacity 是节点 GPU 总数，allocatable 是可分配数；两者都不是实际用量，实际利用率需 DCGM 等监控指标。

### 13.pod 访问 svc

服务的规则如下

```text
<service_name>.<namespace>.svc.cluster.local
```

```text
<service_name>.<namespace>.svc.<后缀>
```

```yaml
# /var/lib/kubelet/config.yaml
clusterDomain: cluster.local
```

### 14.设置默认命名空间

参见 [切换上下文和默认命名空间](k8s_advance.md)。

### 15.secret
```bash
# 查看secret类型
kubectl get secret ragflow-env-config -o yaml | grep type

# 解码单个键
kubectl get secret ragflow-env-config \
-o jsonpath='{.data.MYSQL_PASSWORD}' | base64 -d

# 批量解码查看
kubectl get secret ragflow-env-config -o json \
| jq -r '.data | map_values(@base64d)'

# 查看所有key
kubectl get secret ragflow-env-config -o json | jq '.data'

# 修改值
kubectl patch secret ragflow-env-config \
-p='{"stringData":{"MYSQL_PASSWORD":"newpass123"}}'
```

## 四、kubeadm 证书检查与续期

> 先核对集群是由 kubeadm 管理还是由其他工具或外部 CA 签发。直接删除证书或 kubeconfig 可能导致控制面和客户端同时失联。本节只讨论 kubeadm 管理的证书。

1. 先做只读检查，确认本机 kubeadm 版本、到期证书及其签发者。逐台核对控制面节点，避免遗漏。
2. 维护前备份 `/etc/kubernetes`、相关配置和 etcd，保护备份中的私钥，确认能从控制台访问主机并验证恢复流程。
3. 参照[对应版本的证书管理文档](https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/)选择续期范围。`kubeadm certs renew all` 会续签所有受管证书，只有确认范围后才执行。外部 CA 证书交由签发方处理。
4. 按节点依次重启需重新加载证书的控制面组件，更新使用旧客户端证书的 kubeconfig。每台节点恢复正常后再继续。异常时停止变更，核对组件日志并按备份方案恢复。

```bash
kubeadm version
kubeadm certs check-expiration
kubectl get --raw='/readyz'
kubectl get nodes
```

旧环境的 `kubeadm alpha certs` 命令和 Kubernetes 1.17.3 定制脚本仅用于追溯。重部署后的存储恢复案例见本页 FAQ。

## 五、修改 service 默认端口范围

> 默认范围 30000-32767

### 1、k8s

二进制 systemd 部署修改 unit 文件；kubeadm 部署修改静态 Pod 清单 `/etc/kubernetes/manifests/kube-apiserver.yaml` 中的同一参数。

```bash
cat /etc/systemd/system/kube-apiserver.service | grep node-port
```

```text
--service-node-port-range=80-32767 \
```

### 2、k3s

```bash
k3s server --kube-apiserver-arg --service-node-port-range=80-32767
```

已安装的服务修改 `/etc/systemd/system/k3s.service`（`--kube-apiserver-arg service-node-port-range=80-32767` 与 `--kube-apiserver-arg="service-node-port-range=80-32767"` 两种写法等价）：

```bash
cat /etc/systemd/system/k3s.service
# ExecStart=/usr/local/bin/k3s \
#     server --kube-apiserver-arg="service-node-port-range=80-32767"

systemctl daemon-reload
systemctl restart k3s
```

## 六、Pod Pid限制

```yaml
# /var/lib/kubelet/config.yaml
podPidsLimit: 1024
```

```bash
# /proc/sys/kernel/pid_max 定义了可以分配给进程的最大进程 ID（PID）
sysctl -w kernel.pid_max=65535
# 持久化：在 /etc/sysctl.conf 写入 kernel.pid_max = 65535 后执行
sysctl -p
```

## 七、FAQ

### 1、flannel网络已存在

1. NetworkPlugin cni failed to set up pod "xxxxx" network: failed to set bridge addr: "cni0" already has an IP address different from10.x.x.x - Error

```bash
ip link set cni0 down
ip link set flannel.1 down 
ip link delete cni0
ip link delete flannel.1
systemctl restart containerd
systemctl restart kubelet
```

2. k8s cluster ping 10.96.0.1 no route

> iptables 模式下 ClusterIP 不响应 ICMP，ping 不通不代表故障，应以 `curl -k https://10.96.0.1:443/version` 验证；ipvs 模式会把 ClusterIP 绑定到 kube-ipvs0，因此可以 ping 通。

```bash
kubectl edit cm kube-proxy -n kube-system
...
    kind: KubeProxyConfiguration
    metricsBindAddress: ""
    mode: "ipvs"
...
```

3. kube-proxy Failed to retrieve node info: Unauthorized

> 报错日志来看是证书验证失败，github上看到了有此问题的解决方法 ，需要删除kube-proxy 依赖的secret
>
> 可能是多次运行kubeadm，导致集群里保存的证书和新生成的证书不一致

```bash
kubectl delete secret -n kube-system kube-proxy-token-kgrw7
```

完整排查过程见本页 FAQ 3。

4. k8s 修改 pod-network-cidr 地址范围

> --pod-network-cidr=10.244.0.0/16 -> --pod-network-cidr=192.168.0.0/16

仅改 kubeadm-config 不会改变运行中的组件。需要同步修改：`/etc/kubernetes/manifests/kube-controller-manager.yaml` 的 `--cluster-cidr`、kube-proxy ConfigMap 的 `clusterCIDR`，以及 CNI 自身的网段配置（如 flannel 的 `net-conf.json`），再重建相关 Pod。

```bash
kubectl -n kube-system edit cm kubeadm-config
vim /etc/kubernetes/manifests/kube-controller-manager.yaml
kubectl -n kube-system edit cm kube-proxy
```

```bash
kubectl cluster-info dump | grep -m 1 cluster-cidr
```

### 2、k8s证书过期，重新部署出问题，恢复数据和集群

> 本案例基于旧版 in-tree RBD 卷插件（`kubernetes.io/rbd`）与 `kubernetes-dynamic-pvc-*` 命名。该插件已废弃并在新版本移除，新集群应使用 Ceph CSI（`rbd.csi.ceph.com`），镜像名为 `csi-vol-*`。操作前确认存储类型与备份。

1. 查看源pvc关系

```text
[root@node1]# kubectl get pvc
NAME                                     STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   AGE
data-mariadb-master-0                    Bound    pvc-16840bfc-4a3b-45de-8250-3c71044c00ce   1000Gi     RWO            ceph-rbd       359d
data-mariadb-slave-0                     Bound    pvc-3a4b00ba-7fd9-4eb3-93ef-b4ea96648761   160Gi      RWO            ceph-rbd       359d
data-mariadb-slave-1                     Bound    pvc-12e8300a-3ef3-4ebe-a728-ec325666e675   160Gi      RWO            ceph-rbd       359d
data-mariadb-slave-2                     Bound    pvc-be01ef0f-51f9-4654-964b-288f74f5d43f   160Gi      RWO            ceph-rbd       359d
```

2. 查看每个节点的rbd挂载关系

```text
[root@node1]# mount|grep rbd
/dev/rbd0 on /var/lib/kubelet/plugins/kubernetes.io/rbd/mounts/k8s-image-kubernetes-dynamic-pvc-d83535a2-774d-11ea-96f9-4a11faeddc0e type ext4 (rw,relatime,seclabel,stripe=1024,data=ordered)
/dev/rbd0 on /var/lib/kubelet/pods/6f364828-81bf-4bdc-9145-3d105f140932/volumes/kubernetes.io~rbd/pvc-c9b4b571-4c3c-46bf-8c67-1f1fc204dd6b type ext4 (rw,relatime,seclabel,stripe=1024,data=ordered)
/dev/rbd1 on /var/lib/kubelet/plugins/kubernetes.io/rbd/mounts/k8s-image-kubernetes-dynamic-pvc-d816cdfb-774d-11ea-96f9-4a11faeddc0e type ext4 (rw,relatime,seclabel,stripe=1024,data=ordered)
/dev/rbd1 on /var/lib/kubelet/pods/f1baca67-5ae2-4916-8e67-c9a37a51b94b/volumes/kubernetes.io~rbd/pvc-292d52f7-22b3-4af9-9633-94e09a0f8bef type ext4 (rw,relatime,seclabel,stripe=1024,data=ordered)
/dev/rbd8 on /var/lib/kubelet/plugins/kubernetes.io/rbd/mounts/k8s-image-kubernetes-dynamic-pvc-fc5a0ab3-220b-11ea-8d64-8e19e7bc2052 type ext4 (rw,relatime,seclabel,stripe=1024,data=ordered)
/dev/rbd8 on /var/lib/kubelet/pods/45de1bb4-5863-4dac-93f1-fd801a5a2f4d/volumes/kubernetes.io~rbd/pvc-16840bfc-4a3b-45de-8250-3c71044c00ce type ext4 (rw,relatime,seclabel,stripe=1024,data=ordered)
```

```bash
kubectl get pv pvc-XXXXXXXXXXXXXXXXXXXXXXXXX -o yaml
```

```text
imageName: csi-vol-YYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYY
```

3. 查看pv pool 里面的rbd

```text
rbd ls k8s
kubernetes-dynamic-pvc-045ec64a-2092-11ea-8d64-8e19e7bc2052
kubernetes-dynamic-pvc-0eef530b-206b-11ea-8d64-8e19e7bc2052
```

4. 重新创建应用，删除应用，查看当前应用的pvc，将pvc对应的rbd删除，并将旧的rbd重命名为当前pvc，最后再重新创建应用

- remove (rm)
- rename (mv)
- copy (cp)

```bash
rbd rm k8s/kubernetes-dynamic-pvc-d95e5e92-3c7e-11eb-9d5a-6a0e4650a17b
rbd mv k8s/kubernetes-dynamic-pvc-fc5a0ab3-220b-11ea-8d64-8e19e7bc2052 k8s/kubernetes-dynamic-pvc-d95e5e92-3c7e-11eb-9d5a-6a0e4650a17b
```

5. 其他

```bash
ceph osd dump | grep full_ratio
ceph osd set-full-ratio 0.98
ceph osd set-backfillfull-ratio 0.95
```

> 0.98 的 full ratio 风险很高，仅作当时应急记录，常规集群保持默认值。

### 3、记一次 kube-flannel pod启动异常

> 第一现象，kube-flannel一直启不起来，不断重启

```bash
kubectl get po -A
```

> 查看pod日志，显示连接不上10.96.0.1:443，即kube-api 服务地址

```bash
kubectl logs -n kube-flannel kube-flannel-ds-7bcbn
```

```text
kubectl get svc -A

NAMESPACE     NAME            TYPE        CLUSTER-IP       EXTERNAL-IP   PORT(S)                  AGE
default       kubernetes      ClusterIP   10.96.0.1        <none>        443/TCP                  5d7h
```

> 尝试去各个节点 连接10.96.0.1:443，均不通

```bash
 curl -kv https://10.96.0.1:443/version
```

> 考虑查看kube-proxy日志

```bash
kubectl logs -n kube-system kube-proxy-p8fdr

...
Failed to retrieve node info: Unauthorized
...
```

> 报错日志来看是证书验证失败 ，需要删除kube-proxy 依赖的secret，让集群重新生成最新的secret

```bash
kubectl delete secret -n kube-system kube-proxy-token-kgrw7
```

> 等待secret重创，删除kube-proxy pod，重启kube-proxy

> 各个节点请求api-server，正常

```bash
 curl -kv https://10.96.0.1:443/version 
```

> 重新部署kube-flannel，查看flannel日志

```text
NetworkPlugin cni failed to set up pod "xxxxx" network: failed to set bridge addr: "cni0" already has an IP address different from10.x.x.x - Error
```

> 删除之前已有网卡，重启服务，等待自动重新创建。清理 cni0/flannel.1 的命令见本页 FAQ 1 第 1 条（运行时为 Docker 时重启 docker，containerd 时重启 containerd）。
