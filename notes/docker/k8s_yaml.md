# Kubernetes 工作负载与 YAML 清单

本页同时包含独立清单、Helm 模板和命令行片段。独立 YAML 可先用 `kubectl apply --dry-run=client -f 文件名` 检查，含模板表达式的片段要先在对应的 [Chart](helm.md) 中渲染。客户端检查无法验证实际集群的准入策略。

## NGINX 与 Service 最小示例

先在隔离的测试命名空间验证标签和端口，再使用下一节带亲和性和配置挂载的 Deployment。保存为 `nginx-test.yaml`，默认只创建集群内的 Service。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: test-deployment
spec:
  replicas: 1
  selector:
    matchLabels:
      app: nginx-test
  template:
    metadata:
      labels:
        app: nginx-test
    spec:
      containers:
        - name: nginx
          image: nginx:stable-alpine
          ports:
            - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: test-service
spec:
  selector:
    app: nginx-test
  ports:
    - port: 80
      targetPort: 80
```

```bash
kubectl apply --dry-run=server -f nginx-test.yaml
kubectl apply -f nginx-test.yaml
kubectl rollout status deployment/test-deployment --timeout=90s
kubectl get endpointslices -l kubernetes.io/service-name=test-service
kubectl port-forward svc/test-service 18080:80
```

另开终端执行 `curl -I http://127.0.0.1:18080/`，预期返回 200。端口转发只检查目标 Pod 的响应，Service 转发还应从集群内部请求 `http://test-service/`。结束后停止转发，仅在确认这些资源由本次新建时使用 `kubectl delete -f nginx-test.yaml` 清理。

## Deployment

这是包含节点选择、亲和性和配置挂载的示例。先在 `test-deployment` 命名空间准备 `service-account-sa`、`config-demo` 和 `dnsmasq-config`，并核对节点标签。HTTP 就绪检查和 TCP 存活检查都使用 Nginx 的 80 端口。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: test-deployment
  namespace: test-deployment
  labels:
    key: val
spec:
  replicas: 1
  selector:
    matchLabels:
      app: test-deployment
  template:
    metadata:
      labels:
        app: test-deployment
        test: "true"
    spec:
      hostAliases:
      - hostnames:
        - test.aa.com
        - test.bb.com
        ip: 192.0.2.10
      - hostnames:
        - test.cc.com
        ip: 192.0.2.11
      tolerations:
      - key: "CriticalAddonsOnly"
        operator: "Exists"
      - operator: "Exists"
        effect: "NoSchedule"
      - operator: "Exists"
        effect: "NoExecute"
      schedulerName: default-scheduler
      nodeSelector:
        resourceGroup: test
      affinity:
        podAntiAffinity:
          preferredDuringSchedulingIgnoredDuringExecution:
          - weight: 1
            podAffinityTerm:
              labelSelector:
                matchExpressions:
                  - key: "test"
                    operator: In
                    values:
                      - "true"
              topologyKey: "kubernetes.io/hostname"
      restartPolicy: Always
      terminationGracePeriodSeconds: 30
      containers:
      - name: test-deployment
        image: docker.io/library/nginx:1.21.3
        imagePullPolicy: IfNotPresent
        ports:
        - containerPort: 80
          name: http
          protocol: TCP
        securityContext:
          runAsUser: 0
        terminationMessagePath: /dev/termination-log
        terminationMessagePolicy: File
        env:
        - name: http_proxy
          value: http://xxxx:3120
        command: ["nginx", "-g", "daemon off;"]
        resources:
          requests:
            cpu: 200m
            memory: 128Mi
          limits:
            cpu: "8"
            memory: 20Gi
        readinessProbe:
          httpGet:
            path: /
            port: http
        livenessProbe:
          tcpSocket:
            port: http
          initialDelaySeconds: 5
          periodSeconds: 10
        volumeMounts:
        - name: config-volume
          mountPath: /etc/kubernetes
        - name: dnsmasq-config
          mountPath: /etc/dnsmasq.conf
          subPath: dnsmasq.conf
      serviceAccountName: service-account-sa
      volumes:
      - name: config-volume
        configMap:
          name: config-demo
      - name: dnsmasq-config
        configMap:
          name: dnsmasq-config
```

## StatefulSet

```yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  annotations:
    meta.helm.sh/release-name: yani
    meta.helm.sh/release-namespace: default
  labels:
    app.kubernetes.io/instance: yani
    app.kubernetes.io/managed-by: Helm
    app.kubernetes.io/name: template
    helm.sh/chart: template-1.0.0
    taskId: yani
  name: yani
  namespace: default
spec:
  podManagementPolicy: OrderedReady
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/instance: yani
      app.kubernetes.io/name: template
  serviceName: yani
  template:
    metadata:
      creationTimestamp: null
      labels:
        app.kubernetes.io/instance: yani
        app.kubernetes.io/managed-by: Helm
        app.kubernetes.io/name: template
        helm.sh/chart: template-1.0.0
    spec:
      containers:
      - command:
        - /bin/sh
        - -c
        - /script/start-script.sh
        image: docker.io/gradiant/jupyter:6.0.3
        imagePullPolicy: IfNotPresent
        livenessProbe:
          failureThreshold: 5
          httpGet:
            path: /
            port: http
            scheme: HTTP
          initialDelaySeconds: 600
          periodSeconds: 10
          successThreshold: 1
          timeoutSeconds: 5
        name: yani
        ports:
        - containerPort: 8888
          name: http
          protocol: TCP
        readinessProbe:
          failureThreshold: 5
          httpGet:
            path: /
            port: http
            scheme: HTTP
          initialDelaySeconds: 30
          periodSeconds: 5
          successThreshold: 1
          timeoutSeconds: 1
        resources:
          limits:
            cpu: 100m
            memory: 128Mi
          requests:
            cpu: 100m
            memory: 128Mi
        securityContext:
          runAsUser: 1001
        terminationMessagePath: /dev/termination-log
        terminationMessagePolicy: File
        volumeMounts:
        - mountPath: /script
          name: start-script
        - mountPath: /home/jovyan
          name: jupyter-pvc
      dnsPolicy: ClusterFirst
      restartPolicy: Always
      schedulerName: default-scheduler
      securityContext:
        fsGroup: 1001
      terminationGracePeriodSeconds: 30
      volumes:
      - configMap:
          defaultMode: 0777
          name: yani-start-script
        name: start-script
      - emptyDir: {}
        name: jupyter-pvc

```

## Job

```yaml
apiVersion: batch/v1  
kind: Job  
metadata:  
  name: hello-job  
spec:
  activeDeadlineSeconds: 60 # 设置Job的超时时间为60秒  
  template:  
    spec:  
      containers:  
      - name: hello-job-container  
        image: busybox  
        command: ["echo", "Hello, Kubernetes Job!"]  
        # 如果你想让容器保持运行一段时间（比如模拟长时间运行的任务），  
        # 可以使用下面的命令替换上面的echo命令。但请注意，这通常不是Job的预期用途。  
        # command: ["sh", "-c", "echo Hello, Kubernetes Job! && sleep 30"]  
      restartPolicy: Never  
  backoffLimit: 0 # 设置为0表示不允许重试，根据你的需求调整
```

## CronJob

下面的任务每分钟运行一次。Kubernetes 1.25 起不再提供 CronJob 的 `batch/v1beta1` 接口。使用 `sh -c` 让容器内的 shell 计算日期。

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: my-cronjob
spec:
  schedule: "* * * * *"
  jobTemplate:
    spec:
      template:
        spec:
          containers:
            - name: hello
              image: busybox:1.36
              command: ["sh", "-c", "date; echo Hello from the Kubernetes cron job"]
          restartPolicy: OnFailure
  successfulJobsHistoryLimit: 3
  failedJobsHistoryLimit: 1
```

保存为 `cronjob.yaml`，在测试命名空间先运行 `kubectl apply --dry-run=server -f cronjob.yaml`。实际创建后用 `kubectl get cronjob,jobs` 检查调度结果，测试完删除本例 CronJob。参见 [CronJob 调度语法](https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/)。

### 调度和保留策略

- `0 8-9 * * *` 在调度时区的每天 8 点、9 点执行。`0,59 8-10 * * *` 在 8、9、10 点的第 0 和 59 分钟触发。
- `spec.concurrencyPolicy` 只控制同一 CronJob 的任务。`Allow` 允许重叠，`Forbid` 在上次仍运行时跳过，`Replace` 用新任务替代旧任务。
- 在 `spec.jobTemplate.spec` 中用 `backoffLimit` 限制失败重试，用 `activeDeadlineSeconds` 限制 Job 的运行时间。
- `successfulJobsHistoryLimit` 和 `failedJobsHistoryLimit` 分别保留成功及失败的 Job。设成 0 会清掉对应历史。参见 [CronJob 文档](https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/)。

### 让任务查询节点

如果确实要周期性列出节点，先准备下文的 `node-reader` 身份和绑定。将上述 CronJob 放到 `hpa` 命名空间，给 Pod 模板的 `spec` 设置 `serviceAccountName: node-reader`，将容器换成包含 kubectl 的受信镜像，命令换成 `["kubectl", "get", "nodes"]`。用 [任务排查步骤](k8s_use.md) 验证。

## ConfigMap

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: config-demo
  namespace: kube-system
data:
  scheduler-config.yaml: |
    apiVersion: kubescheduler.config.k8s.io/v1
    kind: KubeSchedulerConfiguration
    profiles:
    - schedulerName: d-scheduler
    - schedulerName: image-locality-scheduler
```

下面是 Helm 模板片段，需要在对应 Chart 中用 `helm template` 渲染后检查，不能直接作为 Kubernetes 清单提交。

```text
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ include "common.names.fullname" . }}-start-script
  namespace: {{ .Release.Namespace | quote }}
  labels: {{- include "common.labels.standard" . | nindent 4 }}
    {{- if .Values.commonLabels }}
    {{- include "common.tplvalues.render" ( dict "value" .Values.commonLabels "context" $ ) | nindent 4 }}
    {{- end }}
  {{- if .Values.commonAnnotations }}
  annotations: {{- include "common.tplvalues.render" ( dict "value" .Values.commonAnnotations "context" $ ) | nindent 4 }}
  {{- end }}
data:
  start-script.sh: |
    {{- .Values.script | nindent 4 }}
```

```yaml
script: |
  #!/bin/sh
  echo "hl" > /tmp/yani
```

## ServiceAccount

两个示例各自独立。上文 Deployment 使用 `test-deployment` 命名空间中的 `service-account-sa`，不调用 API。查询节点的 CronJob 使用 `hpa` 命名空间中的 `node-reader`。先确认对应命名空间存在，仅创建实际需要的对象。

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: service-account-sa
  namespace: test-deployment
automountServiceAccountToken: false
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: node-reader
  namespace: hpa
```

## ClusterRole

只给 `kubectl get nodes` 所需的列表权限。需要调度 Pod、更新绑定或维护租约的完整示例单独放在 [自定义调度器](kube-scheduler.md)。普通任务不需要继承调度器的写权限。

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: demo-node-reader
rules:
  - apiGroups: [""]
    resources: ["nodes"]
    verbs: ["list"]
```

## ClusterRoleBinding

节点是集群级资源。只有确认业务确实需要查看节点列表时才创建以下绑定。普通的命名空间内访问优先考虑 Role 和 RoleBinding。

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: demo-node-reader
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: demo-node-reader
subjects:
  - kind: ServiceAccount
    name: node-reader
    namespace: hpa
```

有身份模拟权限的管理员可以运行下面两条只读检查。若该身份没有其他授权，应分别得到 `yes`、`no`。测试结束后先删除本次创建的任务与绑定，再清理本次新建的角色和服务账号。

```bash
kubectl auth can-i list nodes --as=system:serviceaccount:hpa:node-reader
kubectl auth can-i delete nodes --as=system:serviceaccount:hpa:node-reader
```

[RBAC 说明](https://kubernetes.io/docs/reference/access-authn-authz/rbac/) · [为 Pod 配置服务账号](https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/)

## DaemonSet

用每个节点一个 Pod 的方式查看容器内的 DNS 配置。只读取容器内的 `/etc/resolv.conf`，避免覆盖宿主机文件。在隔离的测试集群执行，完成后移除本例 DaemonSet。

```yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: dns-check
spec:
  selector:
    matchLabels:
      app: dns-check
  template:
    metadata:
      labels:
        app: dns-check
    spec:
      containers:
        - name: dns-check
          image: busybox:1.36
          command: ["sh", "-c"]
          args:
            - |
              cat /etc/resolv.conf
              sleep 3600
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
```

执行 `kubectl get pods -l app=dns-check -o wide` 查看调度位置，用 `kubectl logs -l app=dns-check --prefix` 对照不同节点的 DNS 配置。

## Service

下面是从集群导出的 Service 示例。新建 Service 时通常省略 `clusterIP`/`clusterIPs`，由集群自动分配。

```yaml
apiVersion: v1
kind: Service
metadata:
  annotations:
    meta.helm.sh/release-name: ingress-apisix
    meta.helm.sh/release-namespace: ingress-apisix
  labels:
    app.kubernetes.io/component: etcd
    app.kubernetes.io/instance: ingress-apisix
    app.kubernetes.io/managed-by: Helm
    app.kubernetes.io/name: etcd
    app.kubernetes.io/version: 3.5.10
    helm.sh/chart: etcd-9.7.3
  name: apisix-etcd
  namespace: ingress-apisix
spec:
  internalTrafficPolicy: Cluster
  ipFamilies:
  - IPv4
  ipFamilyPolicy: SingleStack
  ports:
  - name: client
    port: 2379
    protocol: TCP
    targetPort: client
  - name: peer
    port: 2380
    protocol: TCP
    targetPort: peer
  selector:
    app.kubernetes.io/component: etcd
    app.kubernetes.io/instance: ingress-apisix
    app.kubernetes.io/name: etcd
  sessionAffinity: None
  type: ClusterIP
```

下面是 Helm 模板片段，需要在对应 Chart 中用 `helm template` 渲染后检查。

```text
{{- $serviceType := .Values.service.type -}}
apiVersion: v1
kind: Service
metadata:
  name: {{ include "common.names.fullname" . }}
  namespace: {{ .Release.Namespace | quote }}
  labels: {{- include "common.labels.standard" . | nindent 4 }}
    {{- if .Values.commonLabels }}
    {{- include "common.tplvalues.render" ( dict "value" .Values.commonLabels "context" $ ) | nindent 4 }}
    {{- end }}
  {{- if .Values.commonAnnotations }}
  annotations: {{- include "common.tplvalues.render" ( dict "value" .Values.commonAnnotations "context" $ ) | nindent 4 }}
  {{- end }}
spec:
  type: {{ .Values.service.type }}
  sessionAffinity: {{ default "None" .Values.service.sessionAffinity }}
  {{- if and .Values.service.clusterIP (eq .Values.service.type "ClusterIP") }}
  clusterIP: {{ .Values.service.clusterIP }}
  {{- end }}
  {{- if and .Values.service.loadBalancerIP (eq .Values.service.type "LoadBalancer") }}
  loadBalancerIP: {{ .Values.service.loadBalancerIP }}
  {{- end }}
  {{- if and (eq .Values.service.type "LoadBalancer") .Values.service.loadBalancerSourceRanges }}
  loadBalancerSourceRanges: {{- toYaml .Values.service.loadBalancerSourceRanges | nindent 4 }}
  {{- end }}
  {{- if or (eq .Values.service.type "LoadBalancer") (eq .Values.service.type "NodePort") }}
  externalTrafficPolicy: {{ .Values.service.externalTrafficPolicy | quote }}
  {{- end }}
  ports:
    {{- range .Values.service.ports }}
    - name: {{ .name }}
      port: {{ .port }}
      targetPort: {{ .targetPort }}
      {{- if and (or (eq $serviceType "NodePort") (eq $serviceType "LoadBalancer")) (not (empty .nodePort)) }}
      nodePort: {{ .nodePort }}
      {{- end }}
    {{- end }}
  selector: {{- include "common.labels.matchLabels" . | nindent 4 }}
```

对应的 values 片段：

```yaml
service:
  type: ClusterIP # clusterIP LoadBalancer NodePort
  ports:
    - name: http
      port: 80
      targetPort: http
```

## Ingress

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  annotations:
    meta.helm.sh/release-name: yani
  generation: 1
  labels:
    app.kubernetes.io/instance: yani
  name: yani
  namespace: default
spec:
  ingressClassName: nginx
  rules:
  - host: hl.test.com
    http:
      paths:
      - backend:
          service:
            name: yani
            port:
              number: 80
        path: /
        pathType: Prefix
```

下面是 Helm 模板片段，需要在对应 Chart 中用 `helm template` 渲染后检查。

```text
{{- if .Values.ingress.enabled -}}
{{- $fullName := include "common.names.fullname" . -}}
{{- $httpPort := .Values.service.port -}}
{{- $pathType := .Values.ingress.pathType -}}
apiVersion: {{ include "common.capabilities.ingress.apiVersion" . }}
kind: Ingress
metadata:
  name: {{ .Release.Name }}
  namespace: {{ .Release.Namespace | quote }}
  labels: {{- include "common.labels.standard" . | nindent 4 }}
    {{- if .Values.commonLabels }}
    {{- include "common.tplvalues.render" ( dict "value" .Values.commonLabels "context" $ ) | nindent 4 }}
    {{- end }}
spec:
  {{- if .Values.ingress.ingressClassName }}
  ingressClassName: {{ .Values.ingress.ingressClassName | quote }}
  {{- end }}
  rules:
  {{- range .Values.ingress.hosts }}
  - host: {{ .host }}
    http:
      paths:
      {{- range .paths }}
      - path: {{ default "/" .path }}
        pathType: {{ default "Prefix" $pathType }}
        backend:
          service:
            name: {{ $fullName }}
            port:
              number: {{ .port | default $httpPort }}
      {{- end }}
  {{- end }}
{{- end }}
```

对应的 values 片段：

```yaml
ingress:
  enabled: true
  ingressClassName: nginx
  pathType: Prefix
  apiVersion: "networking.k8s.io/v1"
  hosts:
  - host: hl.test.com
    paths:
    - path: /
      port: 80
```

## Pod

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: test-pod
spec:
  schedulerName: default-scheduler
  containers:
  - name: test-pod
    image: docker.io/library/nginx:1.21.3
```

## Secret

应用凭据使用独立的 Secret。不要把 `kubectl config view --raw` 的输出放进共享清单或日志，Base64 编码也无法隐藏内容。下面用虚构数据说明字段位置。

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: example-settings
type: Opaque
stringData:
  endpoint: "https://example.invalid"
```

如需查询集群 API，优先使用 [ServiceAccount](#serviceaccount)。

## ServiceMonitor

```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  annotations:
    meta.helm.sh/release-name: ingress-apisix
    meta.helm.sh/release-namespace: ingress-apisix
  labels:
    app.kubernetes.io/instance: ingress-apisix
    app.kubernetes.io/managed-by: Helm
    app.kubernetes.io/name: apisix
    app.kubernetes.io/version: 3.9.1
    helm.sh/chart: apisix-2.8.1
    release: ai-kube-prometheus-stack
  name: apisix
  namespace: ingress-apisix
spec:
  endpoints:
  - interval: 15s
    path: /apisix/prometheus/metrics
    scheme: http
    targetPort: prometheus
  namespaceSelector:
    matchNames:
    - ingress-apisix
  selector:
    matchLabels:
      app.kubernetes.io/instance: ingress-apisix
      app.kubernetes.io/managed-by: Helm
      app.kubernetes.io/name: apisix
      app.kubernetes.io/service: apisix-prometheus-metrics
      app.kubernetes.io/version: 3.9.1
      helm.sh/chart: apisix-2.8.1
```

## PodMonitor

```yaml
apiVersion: monitoring.coreos.com/v1
kind: PodMonitor
metadata:
  labels:
    app: apisix-etcd
    app.kubernetes.io/instance: ingress-apisix
    app.kubernetes.io/name: etcd
    app.kubernetes.io/version: 3.5.10
    release: ai-kube-prometheus-stack
  name: apisix-etcd
  namespace: monitoring
spec:
  podMetricsEndpoints:
  - interval: 15s
    path: /metrics
    scheme: http
    port: client
  namespaceSelector:
    matchNames:
    - ingress-apisix
  selector:
    matchLabels:
      app.kubernetes.io/instance: ingress-apisix
      app.kubernetes.io/name: etcd
      app.kubernetes.io/component: etcd
```

## Namespace

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: aaa
```

## api-resources

```text
NAME                              SHORTNAMES   APIVERSION                             NAMESPACED   KIND
bindings                                       v1                                     true         Binding
componentstatuses                 cs           v1                                     false        ComponentStatus
configmaps                        cm           v1                                     true         ConfigMap
endpoints                         ep           v1                                     true         Endpoints
events                            ev           v1                                     true         Event
limitranges                       limits       v1                                     true         LimitRange
namespaces                        ns           v1                                     false        Namespace
nodes                             no           v1                                     false        Node
persistentvolumeclaims            pvc          v1                                     true         PersistentVolumeClaim
persistentvolumes                 pv           v1                                     false        PersistentVolume
pods                              po           v1                                     true         Pod
podtemplates                                   v1                                     true         PodTemplate
replicationcontrollers            rc           v1                                     true         ReplicationController
resourcequotas                    quota        v1                                     true         ResourceQuota
secrets                                        v1                                     true         Secret
serviceaccounts                   sa           v1                                     true         ServiceAccount
services                          svc          v1                                     true         Service
mutatingwebhookconfigurations                  admissionregistration.k8s.io/v1        false        MutatingWebhookConfiguration
validatingwebhookconfigurations                admissionregistration.k8s.io/v1        false        ValidatingWebhookConfiguration
customresourcedefinitions         crd,crds     apiextensions.k8s.io/v1                false        CustomResourceDefinition
apiservices                                    apiregistration.k8s.io/v1              false        APIService
apisixclusterconfigs              acc          apisix.apache.org/v2                   false        ApisixClusterConfig
apisixconsumers                   ac           apisix.apache.org/v2                   true         ApisixConsumer
apisixglobalrules                 agr          apisix.apache.org/v2                   true         ApisixGlobalRule
apisixpluginconfigs               apc          apisix.apache.org/v2                   true         ApisixPluginConfig
apisixroutes                      ar           apisix.apache.org/v2                   true         ApisixRoute
apisixtlses                       atls         apisix.apache.org/v2                   true         ApisixTls
apisixupstreams                   au           apisix.apache.org/v2                   true         ApisixUpstream
controllerrevisions                            apps/v1                                true         ControllerRevision
daemonsets                        ds           apps/v1                                true         DaemonSet
deployments                       deploy       apps/v1                                true         Deployment
replicasets                       rs           apps/v1                                true         ReplicaSet
statefulsets                      sts          apps/v1                                true         StatefulSet
tokenreviews                                   authentication.k8s.io/v1               false        TokenReview
localsubjectaccessreviews                      authorization.k8s.io/v1                true         LocalSubjectAccessReview
selfsubjectaccessreviews                       authorization.k8s.io/v1                false        SelfSubjectAccessReview
selfsubjectrulesreviews                        authorization.k8s.io/v1                false        SelfSubjectRulesReview
subjectaccessreviews                           authorization.k8s.io/v1                false        SubjectAccessReview
horizontalpodautoscalers          hpa          autoscaling/v2                         true         HorizontalPodAutoscaler
cronjobs                          cj           batch/v1                               true         CronJob
jobs                                           batch/v1                               true         Job
certificatesigningrequests        csr          certificates.k8s.io/v1                 false        CertificateSigningRequest
leases                                         coordination.k8s.io/v1                 true         Lease
endpointslices                                 discovery.k8s.io/v1                    true         EndpointSlice
events                            ev           events.k8s.io/v1                       true         Event
flowschemas                                    flowcontrol.apiserver.k8s.io/v1beta3   false        FlowSchema
prioritylevelconfigurations                    flowcontrol.apiserver.k8s.io/v1beta3   false        PriorityLevelConfiguration
nodes                                          metrics.k8s.io/v1beta1                 false        NodeMetrics
pods                                           metrics.k8s.io/v1beta1                 true         PodMetrics
alertmanagerconfigs               amcfg        monitoring.coreos.com/v1alpha1         true         AlertmanagerConfig
alertmanagers                     am           monitoring.coreos.com/v1               true         Alertmanager
podmonitors                       pmon         monitoring.coreos.com/v1               true         PodMonitor
probes                            prb          monitoring.coreos.com/v1               true         Probe
prometheusagents                  promagent    monitoring.coreos.com/v1alpha1         true         PrometheusAgent
prometheuses                      prom         monitoring.coreos.com/v1               true         Prometheus
prometheusrules                   promrule     monitoring.coreos.com/v1               true         PrometheusRule
scrapeconfigs                     scfg         monitoring.coreos.com/v1alpha1         true         ScrapeConfig
servicemonitors                   smon         monitoring.coreos.com/v1               true         ServiceMonitor
thanosrulers                      ruler        monitoring.coreos.com/v1               true         ThanosRuler
ingressclasses                                 networking.k8s.io/v1                   false        IngressClass
ingresses                         ing          networking.k8s.io/v1                   true         Ingress
networkpolicies                   netpol       networking.k8s.io/v1                   true         NetworkPolicy
runtimeclasses                                 node.k8s.io/v1                         false        RuntimeClass
poddisruptionbudgets              pdb          policy/v1                              true         PodDisruptionBudget
clusterrolebindings                            rbac.authorization.k8s.io/v1           false        ClusterRoleBinding
clusterroles                                   rbac.authorization.k8s.io/v1           false        ClusterRole
rolebindings                                   rbac.authorization.k8s.io/v1           true         RoleBinding
roles                                          rbac.authorization.k8s.io/v1           true         Role
priorityclasses                   pc           scheduling.k8s.io/v1                   false        PriorityClass
csidrivers                                     storage.k8s.io/v1                      false        CSIDriver
csinodes                                       storage.k8s.io/v1                      false        CSINode
csistoragecapacities                           storage.k8s.io/v1                      true         CSIStorageCapacity
storageclasses                    sc           storage.k8s.io/v1                      false        StorageClass
volumeattachments                              storage.k8s.io/v1                      false        VolumeAttachment
```

## hostAliases

```bash
cat <<EOF| kubectl apply -f -
apiVersion: v1
kind: Pod
metadata:
  name: test
spec:
  hostAliases:
  - hostnames:
    - test.aa.com
    ip: 192.0.2.1
  - hostnames:
    - test1.aa.com
    - test2.aa.com
    ip: 192.0.2.2
  containers:
  - name: test
    image: busybox:1.28
    imagePullPolicy: IfNotPresent
    command: ["/bin/sh", "-c", "sleep 3000"]
EOF
```

## APISIX etcd 监控示例

两种等价方案：直接用 PodMonitor 抓取 Pod 指标，或经 Service 用 ServiceMonitor 抓取。镜像地址为离线仓库示例，按现场替换。

```yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: apisix-etcd-monitor
  namespace: ingress-apisix
spec:
  selector:
    matchLabels:
      app: apisix-etcd-monitor
  template:
    metadata:
      labels:
        app: apisix-etcd-monitor
    spec:
      hostNetwork: true
      nodeSelector:
        monitor: apisix-etcd
      containers:
      - name: apisix-etcd-monitor
        image: easzlab.io.local:5000/alpine:3.10.4
        ports:
        - name: metrics
          containerPort: 3379
          hostPort: 3379
        command:
        - sh
        - -c
        - tail -f /dev/null
---
apiVersion: monitoring.coreos.com/v1
kind: PodMonitor
metadata:
  labels:
    app: apisix-etcd-monitor
    release: ai-kube-prometheus-stack
  name: apisix-etcd-monitor
  namespace: monitoring
spec:
  podMetricsEndpoints:
  - interval: 15s
    path: /metrics
    scheme: http
    port: metrics
  namespaceSelector:
    matchNames:
    - ingress-apisix
  selector:
    matchLabels:
      app: apisix-etcd-monitor
```

```yaml
apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: apisix-etcd-monitor
  namespace: ingress-apisix
spec:
  selector:
    matchLabels:
      app: apisix-etcd-monitor
  template:
    metadata:
      labels:
        app: apisix-etcd-monitor
    spec:
      hostNetwork: true
      nodeSelector:
        monitor: apisix-etcd
      containers:
      - name: apisix-etcd-monitor
        image: easzlab.io.local:5000/alpine:3.10.4
        ports:
        - name: metrics
          containerPort: 3379
          hostPort: 3379
        command:
        - sh
        - -c
        - tail -f /dev/null
---
apiVersion: v1
kind: Service
metadata:
  name: apisix-etcd-monitor
  namespace: ingress-apisix
  labels:
    app: apisix-etcd-monitor-svc
spec:
  selector:
    app: apisix-etcd-monitor
  ports:
  - name: metrics
    protocol: TCP
    port: 3379
    targetPort: metrics
---
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  labels:
    release: ai-kube-prometheus-stack
  name: apisix-etcd-monitor
  namespace: ingress-apisix
spec:
  endpoints:
  - interval: 15s
    path: /metrics
    scheme: http
    targetPort: metrics
  namespaceSelector:
    matchNames:
    - ingress-apisix
  selector:
    matchLabels:
      app: apisix-etcd-monitor-svc
```

## Jinja2 模板片段

以下 dnsmasq 部署片段与 [dnsmasq 本地 DNS 服务配置](../linux/dns.md) 互补。

> indent=0 指定转换时不增加额外的缩进。
> indent(2)：在生成的 YAML 内容前面添加 2 个空格的缩进，以便在嵌套上下文中正确对齐。

```text
# vars/main.yaml
dnsmasq_replica_count: "{{ groups['dnsmasq'] | length }}"
resources:
  requests:
    cpu: 200m
    memory: 128Mi
  limits:
    cpu: 4
    memory: 4Gi
dnsmasq_global_conf: |
  no-hosts
  no-resolv
  no-poll
  neg-ttl=300
  min-cache-ttl=300
  dns-forward-max=10000
  cache-size=100000
  edns-packet-max=1232
  log-facility=/var/log/dnsmasq.log
  all-servers
  server=114.114.114.114
  server=8.8.8.8
dnsmasq_address_conf: |
  address=/image.ac.com/127.0.0.1
tolerations:
- key: "CriticalAddonsOnly"
  operator: "Exists"
- operator: "Exists"
  effect: "NoSchedule"
- operator: "Exists"
  effect: "NoExecute"
affinity:
  podAntiAffinity:
    preferredDuringSchedulingIgnoredDuringExecution:
    - weight: 1
      podAffinityTerm:
        labelSelector:
          matchExpressions:
            - key: "{{ ingress_label }}"
              operator: In
              values:
                - "true"
        topologyKey: "kubernetes.io/hostname"
config:
  worker-processes: "auto"
  worker-cpu-affinity: "auto"
  max-worker-connections: "16384"

# value.yaml.j2
image:
  repository: {{ dnsmasq_image }}
  pullPolicy: IfNotPresent
name: {{ dnsmasq_name }}
namespace: {{ dnsmasq_namespace }}
replicaCount: {{ dnsmasq_replica_count}}
podLabel: {{ dnsmasq_label }}
resources:
{{ resources | to_nice_yaml(indent=2) }}
dnsmasqConfig: | # 字符串
  {{ dnsmasq_global_conf | to_nice_yaml | from_yaml | indent(2) }}
  {{ dnsmasq_address_conf | to_nice_yaml | from_yaml | indent(2) }}
config:
  {{ config | to_nice_yaml(indent=0) | indent(2) }}
affinity:
  {{ affinity | to_nice_yaml(indent=2) }}
tolerations:
{{ tolerations | to_nice_yaml(indent=0) }}
  
# resolv.conf.j2
{% for item in groups['dnsmasq'] %}
nameserver {{ item }}
{% endfor %}
options timeout:1 attempts:3 rotate

```

```yaml
nodeSelector:
  ingress: "true"
```

模板化写法（在 Ansible/Jinja2 中渲染）：

```text
nodeSelector:
  {{ ingress_label }}: "true"
```

```text
  tolerations:
  - key: CriticalAddonsOnly
    operator: Exists
  - effect: NoSchedule
    operator: Exists
  - effect: NoExecute
    operator: Exists

# indent=0 指定转换时不增加额外的缩进。
# indent(2)：在生成的 YAML 内容前面添加 2 个空格的缩进，以便在嵌套上下文中正确对齐。
  tolerations:
  {{ tolerations | to_nice_yaml(indent=0) | indent(2) }}
```

## Ansible 部署片段

```text
# file/chart/templates/test.yaml
...
        resources:
          {{- toYaml .Values.resources | nindent 10 }}
...

# file/chart/templates/cm.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: dnsmasq-config
  namespace: {{ .Values.namespace }}
data:
  dnsmasq.conf: |
    {{- .Values.dnsmasqConfig | nindent 4 }}

# task/main.yaml
- name: install
  import_tasks: helm-install.yml
  vars:
    version: "{{ version }}"
    name: "{{ iname }}"

- name: 轮询等待 svc 运行
  wait_for:
    host: "{{ groups['ingress'][0] }}"
    port: "{{ ingress_nodePort }}"
    delay: 10
    timeout: 180

- name: get svc ip
  shell: "{{ kubectl }} get svc test -o jsonpath='{.spec.clusterIP}'"
  register: test_ip

- name: echo stdout
  shell:
    cmd: |
      echo {{ test_ip.stdout }}
  delegate_to: "{{ item }}"
  loop: "{{ groups['ingress'] }}"
  when: etcd.external | default(false) != true

- name: clean
  import_tasks: clean.yml
  when: "'clean' in ansible_run_tags"
  tags:
    - clean
```
