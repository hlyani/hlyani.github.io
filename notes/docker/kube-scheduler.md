# kube-scheduler 调度器配置

[https://kubernetes.io/docs/reference/scheduling/config/](https://kubernetes.io/docs/reference/scheduling/config/)

[https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/)

[https://tanjunchen.github.io/post/2024-04-08-scheduler-framework-03/](https://tanjunchen.github.io/post/2024-04-08-scheduler-framework-03/)

## 一、默认插件

- ImageLocality: score
- TaintToleration: filter, preScore, score
- NodeName: filter
- NodePorts: preFilter, filter
- NodeAffinity: filter, score
- PodTopologySpread: preFilter, filter, preScore, score
- NodeUnschedulable: filter
- NodeResourcesFit：LeastAllocated、MostAllocated、RequestedToCapacityRatio : preFilter, filter, score
- NodeResourcesBalancedAllocation: score
- VolumeBinding:  preFilter, filter, reserve, preBind, score
- VolumeRestrictions: filter
- VolumeZone: filter
- NodeVolumeLimits: filter
- EBSLimits: filter
- GCEPDLimits: filter
- AzureDiskLimits: filter
- InterPodAffinity: preFilter, filter, preScore, score
- PrioritySort: queueSort
- DefaultBinder: bind
- DefaultPreemption: postFilter
- CinderLimits: filter

> EBSLimits、GCEPDLimits、AzureDiskLimits、CinderLimits 等 in-tree 云盘限制插件随 CSI 迁移逐步移除，CSI 场景由 NodeVolumeLimits 等处理。

## 二、扩展点

- queueSort
- preFilter
- filter
- postFilter
- preScore
- score
- reserve
- permit
- preBind
- bind
- postBind

> multiPoint 不是扩展点，而是配置写法：在 `plugins.multiPoint` 中一次性为多个扩展点启用/禁用插件。

## 三、重点插件说明

### 1.DefaultPreemption

默认抢占机制，当调度器发现当前集群中的节点无法满足新Pod的资源需求时，可能会通过抢占低优先级的Pod，腾出足够的资源来满足高优先级Pod的需求。

```text
spec.PreemptionPolicy
PriorityClass
```

> 默认为 PreemptLowerPriority，即该 Pod 可以抢占低优先级的 Pod

### 2.InterPodAffinity

允许用户指定两个或多个 Pod 之间的亲和性要求，确保它们在特定条件下可以调度到相同或相关的节点上。

```text
Affinity
AntiAffinity
```

* requiredDuringSchedulingIgnoredDuringExecution：这是一个强制性的亲和性规则，表示调度时必须满足这些条件。

* preferredDuringSchedulingIgnoredDuringExecution：表示这是一个软要求，调度器会尽量满足，但如果无法满足，也不会阻止调度。

### 3.NodeAffinity

允许用户基于节点的标签来控制 Pod 的调度位置。

```text
nodeSelector
```

### 4.NodeResourcesBalancedAllocation

在多个节点中选择资源分配更加均衡的节点来调度 Pod，通过评估节点的 CPU 和内存利用率，确保 Pod 不会集中在资源过度使用的节点上，也不会导致某些节点的资源闲置不被利用。主要目的是在节点的 CPU 和内存使用之间取得平衡。

1.CPU 和内存使用的均衡性：根据资源利用率，优先选择资源更为均衡的节点。

2.打分机制：节点的打分介于0到100分之间，得分越高表示资源分配越均衡。

### 5.NodeResourcesFit

根据节点的可用资源（如 CPU 和内存）判断 Pod 是否可以调度到该节点。确保每个 Pod 都能分配到满足其资源请求的节点。主要依据 requests 和节点的资源可用性来进行调度决策。

### 6.PodTopologySpread

确保 Pods 在指定的拓扑域（例如可用区、区域或其他标签）之间均匀分布。该功能对于增强应用程序的弹性和可用性非常有用，因为可以防止 Pods 集中在单个故障域中。

1.拓扑域：pods 应该分布的区域。包括不同的节点、可用区或区域。

2.分布约束：可以定义约束，指定在每个拓扑域中可以存在多少 Pods。例如 ，可能希望在每个可用区中至少有一个 Pod。

3.权重：可以为不同的拓扑域分配权重，从而允许优先考虑在某些域之间的分布。



## 四、部署示例

此清单包含调度器的服务账号、集群角色、绑定和调度配置。检查绑定的 `roleRef.name`、主体命名空间与 Pod 的服务账号是否匹配。仅需读取节点的任务见 [节点只读示例](k8s_yaml.md#clusterrole)。

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: multipoint-scheduler-sa
  namespace: kube-system
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: multipoint-scheduler-cr
rules:
  - apiGroups: [""]
    resources:
      - pods
      - pods/logs
      - pods/status
      - pods/binding
      - bindings
      - nodes
      - events
      - services
      - namespaces
      - configmaps
      - secrets
      - serviceaccounts
      - resourcequotas
      - replicationcontrollers
      - persistentvolumes
      - persistentvolumeclaims
    verbs:
      - get
      - list
      - watch
      - create
      - update
      - patch
      - delete
  - apiGroups: ["apps"]
    resources:
      - replicasets
      - statefulsets
      - deployments
      - daemonsets
    verbs:
      - get
      - list
      - watch
      - create
      - update
      - patch
      - delete
  - apiGroups: ["storage.k8s.io"]
    resources:
      - storageclasses
      - volumeattachments
      - csinodes
      - csidrivers
      - csistoragecapacities
    verbs:
      - get
      - list
      - watch
  - apiGroups: ["policy"]
    resources:
      - poddisruptionbudgets
    verbs:
      - get
      - list
      - watch
  - apiGroups: ["scheduling.k8s.io"]
    resources:
      - priorityclasses
    verbs:
      - get
      - list
      - watch
  - apiGroups: ["events.k8s.io"]
    resources:
      - events
    verbs:
      - get
      - list
      - watch
      - create
      - update
      - patch
      - delete
  - apiGroups: ["node.k8s.io"]
    resources:
      - runtimeclasses
    verbs:
      - get
      - list
      - watch
  - apiGroups: ["coordination.k8s.io"]
    resources:
      - leases
    verbs:
      - get
      - list
      - watch
      - create
      - update
      - patch
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: multipoint-scheduler-crb
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: multipoint-scheduler-cr
subjects:
  - kind: ServiceAccount
    name: multipoint-scheduler-sa
    namespace: kube-system
---
apiVersion: v1
kind: ConfigMap
metadata:
  name: multipoint-scheduler-config
  namespace: kube-system
data:
  scheduler-config.yaml: |
    apiVersion: kubescheduler.config.k8s.io/v1
    kind: KubeSchedulerConfiguration
    profiles:
    - schedulerName: d-scheduler
    - pluginConfig:
      - args:
          apiVersion: kubescheduler.config.k8s.io/v1
          hardPodAffinityWeight: 1
          kind: InterPodAffinityArgs
        name: InterPodAffinity
      - args:
          apiVersion: kubescheduler.config.k8s.io/v1
          kind: NodeAffinityArgs
        name: NodeAffinity
      - args:
          apiVersion: kubescheduler.config.k8s.io/v1
          kind: NodeResourcesFitArgs
          scoringStrategy:
            resources:
            - name: cpu
              weight: 1
            - name: memory
              weight: 1
            type: MostAllocated
        name: NodeResourcesFit
      plugins:
        multiPoint:
          enabled:
          - name: TaintToleration
            weight: 2
          - name: NodeAffinity
            weight: 2
          - name: NodeResourcesFit
            weight: 2
          - name: InterPodAffinity
            weight: 2
          - name: ImageLocality
            weight: 25
          disabled:
          - name: NodeResourcesBalancedAllocation
          - name: PodTopologySpread
      schedulerName: image-locality-scheduler
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: multipoint-scheduler
  namespace: kube-system
  labels:
    component: multipoint-scheduler
spec:
  replicas: 2
  selector:
    matchLabels:
      component: multipoint-scheduler
  template:
    metadata:
      labels:
        component: multipoint-scheduler
        name: multipoint-scheduler
        tier: control-plane
    spec:
      containers:
      - name: multipoint-scheduler
        image: easzlab.io.local:5000/k8s.gcr.io/kube-scheduler:v1.26.8   # k8s.gcr.io 已冻结，新镜像请用 registry.k8s.io
        imagePullPolicy: IfNotPresent
        command:
        - kube-scheduler
        - --config=/etc/kubernetes/scheduler-config.yaml
        - --leader-elect=true
        - --leader-elect-resource-name=multipoint-scheduler
        - --logging-format=text
        - --v=6
        resources:
          requests:
            cpu: 200m
            memory: 128Mi
          limits:
            memory: 128Mi
        livenessProbe:
          httpGet:
            path: /healthz
            port: 10259
            scheme: HTTPS
        volumeMounts:
        - name: config-volume
          mountPath: /etc/kubernetes
      serviceAccountName: multipoint-scheduler-sa
      volumes:
      - name: config-volume
        configMap:
          name: multipoint-scheduler-config
```

[https://kubernetes.io/docs/reference/command-line-tools-reference/kube-scheduler/](https://kubernetes.io/docs/reference/command-line-tools-reference/kube-scheduler/)

>         - --logging-format=json
>         - --v=10

>         - --logging-format=text
>         - --v=6

>         - --leader-elect=false
>       
>         - --leader-elect=true
>         - --leader-elect-resource-name=multipoint-scheduler

业务 Pod 通过 `schedulerName` 选择自定义调度器：

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: yani
spec:
  replicas: 1
  selector:
    matchLabels:
     app: yani
  template:
    metadata:
      labels:
        app: yani
    spec:
      schedulerName: image-locality-scheduler
      containers:
      - name: yani
        image: docker.io/library/nginx:1.21.3
        imagePullPolicy: IfNotPresent
```
