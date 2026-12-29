# APISIX 安装与路由验证

## 常用操作

> 以下操作仅用于隔离测试集群。先核对 `kubectl config current-context` 和命名空间，确认管理接口的访问控制与 Service 端口。使用受保护的环境变量 `APISIX_ADMIN_KEY` 提供密钥。不要把密钥写入笔记、命令历史或调试日志。

### 连接管理接口

在一个终端启动本地转发，操作结束后按 Ctrl+C 关闭。服务名与端口请以实际安装结果为准。

```bash
kubectl -n ingress-apisix get svc apisix-admin
kubectl -n ingress-apisix port-forward --address 127.0.0.1 svc/apisix-admin 19180:9180
```

在已设置密钥的另一个 Bash 终端中定义以下函数。后文及 [限速与调优](apisix_tuning.md) 的 `apisix_admin` 示例都使用这个终端。函数从标准输入传递请求头，正文用 `-d` 指定。

```bash
apisix_admin() {
  local endpoint="${1:?请指定管理接口路径}"
  shift
  if [[ -z "${APISIX_ADMIN_KEY:-}" ]]; then
    echo '请先配置管理密钥' >&2
    return 1
  fi
  printf 'X-API-KEY: %s\n' "$APISIX_ADMIN_KEY" |
    curl --noproxy 127.0.0.1 --fail-with-body --silent --show-error \
      -H @- -H 'Content-Type: application/json' \
      "http://127.0.0.1:19180/apisix/admin/$endpoint" "$@"
}
```

### 只读检查

依次查看全局规则、已注册路由和插件列表。发生认证错误时先核对密钥权限和管理接口允许的来源，再继续操作。

```bash
set -o pipefail
apisix_admin global_rules | jq .
apisix_admin routes | jq .
apisix_admin plugins/list | jq .
```

验证网关转发时使用业务端口。将下方地址替换成测试网关，预期由 httpbin 返回请求头。

```bash
curl -i -H 'Host: apisix.ingress.org' 'http://<GATEWAY_IP>:32060/headers'
```

## 一、安装

### 1、chart 包

```bash
helm repo add apisix https://charts.apiseven.com
helm repo update
helm pull apisix/apisix-ingress-controller
helm install apisix apisix/apisix --create-namespace --namespace ingress-apisix
```

### 2、镜像

```bash
docker pull busybox:1.28
docker pull apache/apisix:3.9.1-debian
docker pull bitnami/etcd:3.5.10-debian-11-r2
docker pull apache/apisix-ingress-controller:1.8.2
docker pull apache/apisix-dashboard:3.0.1-alpine
```

```bash
docker save busybox:1.28 apache/apisix:3.9.1-debian bitnami/etcd:3.5.10-debian-11-r2 apache/apisix-ingress-controller:1.8.2 apache/apisix-dashboard:3.0.1-alpine |gzip > ingress-apisix_3.9.1_imgs.tar.gz
```

### 3、配置

```bash
vim apisix/values.yaml
```

```yaml
image:
  repository: easzlab.io.local:5000/apache/apisix
replicaCount: 1
nodeSelector:
  nginx/ingress: ai
initContainer:
  image: easzlab.io.local:5000/busybox
metrics:
  serviceMonitor:
    enabled: true
    namespace: "ingress-apisix"
    labels:
      release: "ai-kube-prometheus-stack"
  prometheus:
    enabled: true
etcd:
  enabled: true
dashboard:
  enabled: true
ingress-controller:
  enabled: true
  config:
    apisix:
      adminAPIVersion: "v3"
```

nodeSelector 两种写法（按主机名或按标签，二选一）：

```yaml
nodeSelector:
  kubernetes.io/hostname: <NODE_HOSTNAME>
```

```yaml
nodeSelector:
  nginx/ingress: ai
```

```yaml
resources: 
  requests:
    cpu: 100m
    memory: 128Mi
  limits:
    cpu: 16
    memory: 32Gi
```

```yaml
tolerations:
  - key: "dedicated"
    operator: "Equal"
    value: "ingress"
    effect: "NoExecute"
```

```yaml
affinity:
   podAntiAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
        - labelSelector:
            matchExpressions:
              - key: app
                operator: In
                values:
                  - nginx-ingress
          topologyKey: kubernetes.io/hostname
```

```bash
vim apisix/charts/etcd/values.yaml
```

```yaml
image:
  registry: easzlab.io.local:5000
replicaCount: 1
nodeSelector:
  nginx/ingress: ai
persistence:
  enabled: false
```

```bash
vim apisix/charts/apisix-dashboard/values.yaml
```

```yaml
replicaCount: 1
image:
  repository: easzlab.io.local:5000/apache/apisix-dashboard
nodeSelector:
  nginx/ingress: ai
```

```bash
vim apisix/charts/apisix-ingress-controller/values.yaml
```

```yaml
replicaCount: 1
image:
  repository: easzlab.io.local:5000/apache/apisix-ingress-controller
config:
  apisix:
    serviceNamespace: ingress-apisix
    adminAPIVersion: "v3"
initContainer:
  image: easzlab.io.local:5000/busybox
nodeSelector:
  nginx/ingress: ai
```

```yaml
serviceMonitor:
  enabled: false
  namespace: "ingress-apisix"
  labels:
    release: "ai-kube-prometheus-stack"
```

修改Ingress class

```bash
vim charts/apisix-ingress-controller/values.yaml
```

```text
.Values.config.kubernetes.ingressClass
```

```text
 ingressClass: "apisix" ->  ingressClass: "nginx"
```

### 4、部署

```bash
helm install -n ingress-apisix apisix .
```

### 5、test

```bash
kubectl apply -f -<<EOF
apiVersion: apps/v1
kind: Deployment
metadata:
  name: test-httpbin
  labels:
    app: test-httpbin
spec:
  replicas: 1
  selector:
    matchLabels:
      app: test-httpbin
  template:
    metadata:
      labels:
        app: test-httpbin
    spec:
      containers:
      - name: nginx
        image: easzlab.io.local:5000/kennethreitz/httpbin
        ports:
        - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: test-httpbin-svc
spec:
  ports:
  - port: 80
    targetPort: 80
    protocol: TCP
    name: http
  selector:
    app: test-httpbin
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: test-httpbin-ingress
spec:
  ingressClassName: apisix
  rules:
  - host: apisix.ingress.org
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: test-httpbin-svc
            port:
              number: 80
EOF
```



## 二、Ingress

### 1、ingress

> vim ingress-apisix.yaml

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: apisix-ingress
spec:
  ingressClassName: apisix
  rules:
    - host: apisix.ingress.org
      http:
        paths:
          - backend:
              service:
                name: nginx1-svc
                port:
                  number: 80
            path: /v1
            pathType: Prefix
          - backend:
              service:
                name: nginx2-svc
                port:
                  number: 80
            path: /v2
            pathType: Prefix
          - backend:
              service:
                name: httpbin
                port:
                  number: 80
            path: /get
            pathType: Prefix
```

### 2、ApisixRoute

```yaml
apiVersion: apisix.apache.org/v2
kind: ApisixRoute
metadata:
  name: httpserver-route
spec:
  http:
  - name: rule1
    match:
      hosts:
      - httpbin.example.com
      paths:
      - /*
    backends:
       - serviceName: httpbin
         servicePort: 80
```

> 配置多个域名和路径

```yaml
  - name: rule1
    match:
      hosts:
      - local.example.com
      - local01.example.com
      paths:
      - /*
      - /api
    backends:
       - serviceName: httpbin
         servicePort: 80
```

> regex

```yaml
  - name: httpserver-route
    match:
      hosts:
      - local.example.com
      paths:
      - /api*
    backends:
    - serviceName: httpbin
      servicePort: 8000
    plugins:
    - name: proxy-rewrite 
      enable: true
      config: 
        regex_uri: ["^/api(/|$)(.*)", "/$2"]
```

> gzip

```yaml
      plugins:
        - name: gzip
          enable: true
```

> http to https

```yaml
    plugins:
    - name: redirect
      enable: true
      config: 
        http_to_https: true
```

> 域名跳转

```yaml
    plugins:
    - name: redirect
      enable: true
      config: 
        uri: "https://local01.example.com$request_uri"
```

> rewrite路径跳转，/api/header -> /header

redirect 插件返回 302 外部跳转：

```yaml
    plugins:
    - name: redirect
      enable: true
      config: 
        regex_uri: ["^/api(/|$)(.*)", "/$2"] 
```

proxy-rewrite 插件做内部改写：

```yaml
    plugins:
    - name: proxy-rewrite 
      enable: true
      config: 
        regex_uri: ["^/api(/|$)(.*)", "/$2"] 
```

> /header -> /api/header

```yaml
    plugins:
    - name: proxy-rewrite 
      enable: true
      config: 
        uri: /api/$uri
```

> 基于用户名和密码认证

```yaml
apiVersion: apisix.apache.org/v2
kind: ApisixConsumer
metadata:
  name: httpserver-basicauth
spec:
  authParameter:
    basicAuth:
      value:
        username: demo
        password: <BASIC_AUTH_PASSWORD>
---
apiVersion: apisix.apache.org/v2
kind: ApisixRoute
metadata:
  name: httpserver-route
spec:
  http:
  - name: httpserver-route
    match:
      hosts:
      - local.example.com
      paths:
      - /*
    backends:
    - serviceName: httpbin
      servicePort: 8000
    authentication:
      enable: true 
      type: basicAuth
```

```bash
curl -i -u demo:<BASIC_AUTH_PASSWORD> https://local.example.com/
```

## 三、instance

```bash
kubectl run httpbin --image kennethreitz/httpbin --port 80
kubectl expose pod httpbin --port 80
```

```bash
curl --location -H "Host: apisix.ingress.org" --request GET "http://<GATEWAY_IP>:32431/get?foo1=bar1&foo2=bar2"
```

需要两个不同路径的 Nginx 后端时，请先部署[网关测试应用](gateway_demo.md)。下面的路由示例使用上面的 httpbin 服务。

httpbin-route.yaml

```yaml
apiVersion: apisix.apache.org/v2
kind: ApisixRoute
metadata:
  name: httpbin-route
spec:
  http:
    - name: route-1
      match:
        hosts:
          - httpbin.org
        paths:
          - /*
      backends:
        - serviceName: httpbin
          servicePort: 80
```

```bash
curl httpbin.org:32060/headers
```

## 四、监控

```bash
curl -i http://$(kubectl get svc -n ingress-apisix apisix-prometheus-metrics -o jsonpath="{.spec.clusterIP}"):9091/apisix/prometheus/metrics
```

> 主要指标

[https://apisix.apache.org/docs/apisix/plugins/prometheus/#using-grafana-to-graph-the-metrics](https://apisix.apache.org/docs/apisix/plugins/prometheus/#using-grafana-to-graph-the-metrics)

[https://apisix.apache.org/zh/docs/apisix/plugins/prometheus/](https://apisix.apache.org/zh/docs/apisix/plugins/prometheus/)

```text
apisix_http_status
apisix_bandwidth
apisix_http_requests_total
apisix_nginx_http_current_connections
```

PromQL 函数与聚合详解见 [Prometheus](../linux/prometheus.md)。

## 五、Annotations and Config

[https://apisix.apache.org/zh/docs/ingress-controller/concepts/annotations/](https://apisix.apache.org/zh/docs/ingress-controller/concepts/annotations/)

[https://github.com/apache/apisix/blob/release/3.3/conf/config-default.yaml](https://github.com/apache/apisix/blob/release/3.3/conf/config-default.yaml)

## 六、使用

### 1、Dashboard

> port

```bash
kubectl get svc -n ingress-apisix -o jsonpath="{.spec.ports[0].nodePort}" apisix-dashboard
```

> username/password

```text
admin/admin
```

> 这是 Dashboard 默认口令，生产环境必须修改。

> bug
>
> [https://github.com/apache/apisix-dashboard/issues/2791](https://github.com/apache/apisix-dashboard/issues/2791)
>
> apisix dashboard与apisix的配置文件中都配置plugins

### 2、gateway 连接信息

```bash
export NODE_PORT=$(kubectl get -n ingress-apisix -o jsonpath="{.spec.ports[0].nodePort}" services apisix-gateway)
export NODE_IP=$(kubectl get nodes -o jsonpath="{.items[0].status.addresses[0].address}")
echo http://$NODE_IP:$NODE_PORT
```

```bash
export NODE_PORT=$(kubectl get -n ingress-apisix -o jsonpath="{.spec.ports[0].nodePort}" services apisix-gateway)
export apisix=$(echo http://apisix.ingress.org:$NODE_PORT)
```

### 3、分页查看路由

先完成文首的连接和只读检查，保留引号，避免 shell 解释 `&`。

```bash
apisix_admin 'routes?page=1&page_size=10' | jq .
```

### 4、API 使用

查阅 [Admin API](https://apisix.apache.org/docs/apisix/admin-api/) 与 [Control API](https://apisix.apache.org/zh/docs/apisix/control-api/)。下面涉及修改的示例均需提前备份，并确认测试 ID 未被占用。全局规则会影响整个网关。

### 5、gzip 与 HTTP/2

#### gzip

```text
_meta:
  disable: false
buffers.number: 32
buffers.size: 4096
comp_level: 5
http_version: 1.1
min_length: 20
types: '*'
vary: true
```

```json
{
  "_meta": {
    "disable": false
  },
  "buffers": {
    "number": 32,
    "size": 4096
  },
  "comp_level": 5,
  "http_version": 1.1,
  "min_length": 20,
  "types": "*",
  "vary": true
}
```

> enable plugin

```bash
apisix_admin global_rules/demo-gzip -X PUT -d '
{
    "plugins": {
        "gzip": {
           "_meta": {
            "disable": false
          },
          "comp_level": 5,
          "http_version": 1.1,
          "min_length": 20,
          "types": "*",
          "vary": true,
          "buffers": {
          	 "number": 32,
             "size": 4096
          }
        }
    }
}'
```

> 查看

```bash
apisix_admin global_rules/demo-gzip | jq .
```

> 验证

> Accept-Encoding:  gzip, deflate
> Content-Encoding: gzip

```bash
curl apisix.ingress.org:30962/index.html -i -H "Accept-Encoding: gzip"
```

> 仅修改了插件源码且需要热加载时再执行以下操作。普通规则测试可跳过。

```bash
apisix_admin plugins/reload -X PUT
```

> 验证完成后删除本次创建的规则

```bash
apisix_admin global_rules/demo-gzip -X DELETE
```

#### HTTP/2

> config.yaml

```yaml
apisix:
  enable_http2: true
```

### 6、header

```yaml
k8s.apisix.apache.org/response-rewrite-add-header: "testkey1:testval1,testkey2:testval2"
```

```yaml
k8s.apisix.apache.org/response-rewrite-set-header: "testkey1:testval1,testkey2:testval2"
```

```yaml
k8s.apisix.apache.org/response-rewrite-remove-header: "testkey1,testkey2"
```

### 7、upstream timeout

```yaml
  annotations:
    k8s.apisix.apache.org/upstream-read-timeout: "5s"
    k8s.apisix.apache.org/upstream-connect-timeout: "10s"
    k8s.apisix.apache.org/upstream-send-timeout: "10s"
```

### 8、http-to-https

```yaml
  annotations:
    k8s.apisix.apache.org/http-to-https: "true"
```

### 9、use-regex

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: apisix-ingress
  annotations:
    k8s.apisix.apache.org/use-regex: "true"
spec:
  ingressClassName: apisix
  rules:
    - host: apisix.ingress.org
      http:
        paths:
          - backend:
              service:
                name: nginx1-svc
                port:
                  number: 80
            path: /v1/.*/action1
            pathType: ImplementationSpecific
```

### 10、WebSocket

Nginx 代理片段，放在已有 `proxy_pass` 的 location 内。

```nginx
proxy_http_version 1.1;
proxy_set_header Upgrade $http_upgrade;
proxy_set_header Connection "upgrade";
```

对于直接通过管理接口维护的测试路由，先设置 `ROUTE_ID` 并记录原值。下例假设原值为 `false`。

```bash
apisix_admin "routes/${ROUTE_ID:?请先设置测试路由 ID}" | jq .
apisix_admin "routes/$ROUTE_ID" -X PATCH -d '{"enable_websocket":true}'
```

验证完毕后在同一路由上恢复原值。

```bash
apisix_admin "routes/${ROUTE_ID:?请先设置测试路由 ID}" -X PATCH -d '{"enable_websocket":false}'
apisix_admin "routes/$ROUTE_ID" | jq .
```

由 Ingress 控制器管理的路由改用注解。

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: apisix-ingress
  annotations:
    k8s.apisix.apache.org/enable-websocket: "true"
spec:
  ingressClassName: apisix
  rules:
    - host: apisix.ingress.org
      http:
        paths:
          - backend:
              service:
                name: websocket
                port:
                  number: 8765
            path: /ws
            pathType: Exact
```

> client

```python
import asyncio
import websockets

async def main():
  async with websockets.connect("ws://localhost:8765") as websocket:
    message = "Hello, server"
    await websocket.send(message)
    print(f"Sent: {message}")
    response = await websocket.recv()
    print(f"Received: {response}")

asyncio.run(main())
```

> server

```python
import asyncio
import websockets

# 连接处理器（websockets 11+ 只接收 websocket 一个参数，旧版为 (websocket, path)）
async def echo(websocket):
    async for message in websocket:
        print(message)
        await websocket.send(message)

# 启动服务器并永久运行
async def main():
    async with websockets.serve(echo, "0.0.0.0", 8765):
        await asyncio.Future()

asyncio.run(main())
```

```dockerfile
FROM python:3.12.4-alpine3.20

COPY socket_server.py /opt/

RUN pip install websockets -i https://pypi.tuna.tsinghua.edu.cn/simple

CMD ["python", "/opt/socket_server.py"]
```

```bash
kubectl run websocket --image easzlab.io.local:5000/websocket-test:latest --port 8765
kubectl expose pod websocket --port 8765
```

> postman

```text
ws://apisix.ingress.org:30962/ws
```

### 11、Customize Nginx configuration

[https://github.com/apache/apisix/blob/master/docs/zh/latest/customize-nginx-configuration.md](https://github.com/apache/apisix/blob/master/docs/zh/latest/customize-nginx-configuration.md)

[https://github.com/apache/apisix/blob/release/3.3/conf/config-default.yaml](https://github.com/apache/apisix/blob/release/3.3/conf/config-default.yaml)

[http://nginx.org/en/docs/http/ngx_http_core_module.html#http](http://nginx.org/en/docs/http/ngx_http_core_module.html#http)

[https://nginx.org/en/docs/](https://nginx.org/en/docs/)

### 12、Prometheus 与重定向

在测试网关启用 Prometheus。若还需要 CORS，在同一 `plugins` 对象中追加 `"cors": {}`，先按业务要求限定来源。

```bash
apisix_admin global_rules/demo-metrics -X PUT -d '{
  "plugins": {"prometheus": {"prefer_name": true}}
}'
apisix_admin global_rules/demo-metrics | jq .
```

只对 `/test/index.html` 设置重定向时，单独创建一条路由，目标地址换成实际测试地址。使用 302 便于测试后撤销。

```bash
apisix_admin routes/demo-redirect -X PUT -d '{
  "uri": "/test/index.html",
  "plugins": {"redirect": {"uri": "https://example.org/error", "ret_code": 302}}
}'
```

验证结束后只删除本次新建的对象。

```bash
apisix_admin routes/demo-redirect -X DELETE
apisix_admin global_rules/demo-metrics -X DELETE
```

### 13、limit-req

limit-req插件使用`漏桶算法`限制单个客户端对服务的请求速率。

[https://apisix.apache.org/zh/docs/apisix/plugins/limit-req/](https://apisix.apache.org/zh/docs/apisix/plugins/limit-req/)

插件主要参数：

* key用来做请求计数的依据
* rate请求速率（以秒为单位）
* burst支持突发请求量
* nodelay不延迟突发请求

### 14、limit-conn

limit-conn插件用于限制客户端对单个服务的并发请求数。当客户端对路由的并发请求数达到限制时，可以返回自定义的状态码和响应信息。

将上游地址替换为集群内可访问的测试 Service。确认 `demo-conn` 未被占用。

```bash
apisix_admin routes/demo-conn -X PUT -d '
{
	"uri": "/search/*",
	"plugins": {
		"limit-conn": {
			"conn": 10,
			"burst": 0,
			"default_conn_delay": 0.1,
			"rejected_code": 503,
			"key": "remote_addr"
		}
	},
	"upstream": {
		"type": "roundrobin",
		"nodes": {
			"test-httpbin-svc.default.svc.cluster.local:80": 1
		}
	}
}'
```

测试结束后清理本次路由。

```bash
apisix_admin routes/demo-conn -X DELETE
```

### 15、limit-count

limit-count插件使用`固定的窗口算法`，主要用于限制单个客户端在指定时间范围内对服务的总请求数，并且会在HTTP响应头中返回剩余可以请求的个数。

### 16、synchronizing Kubernetes resources to APISIX

```bash
kubectl get cm -n ingress-apisix apisix-configmap -o yaml|sed -e 's/6h/30s/g'|kubectl apply -f -
kubectl get pod -n ingress-apisix -o name|grep controller|xargs kubectl delete -n ingress-apisix
kubectl get cm -n ingress-apisix apisix-configmap -o yaml|sed -e 's/30s/6h/g'|kubectl apply -f -
```

### 性能与故障排查

[Lua 限速、wrk 压测、Nginx 调优与错误响应](apisix_tuning.md)
