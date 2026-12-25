# 网关测试应用

[APISIX](apisix.md) 与 [Ingress NGINX](ingress.md) 使用同一组后端。先在隔离的测试命名空间创建两个 Service，分别提供 `/v1/` 和 `/v2/`。先确认后端能正常响应，再排查路由和域名。

## 部署两个后端

保存为 `example-nginx.yaml`，将以下命令中的 `gateway-demo` 换成已经创建的测试命名空间。路由和后端放在同一命名空间。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-deployment-1
  labels:
    app: nginx-1
spec:
  replicas: 1
  selector:
    matchLabels:
      app: nginx-1
  template:
    metadata:
      labels:
        app: nginx-1
    spec:
      containers:
      - name: nginx
        image: nginx:stable-alpine
        command: ["/bin/sh", "-c", "mkdir /usr/share/nginx/html/v1;echo 'hello nginx-1'>/usr/share/nginx/html/v1/index.html;exec nginx -g 'daemon off;'"]
        ports:
        - containerPort: 80
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-deployment-2
  labels:
    app: nginx-2
spec:
  replicas: 1
  selector:
    matchLabels:
      app: nginx-2
  template:
    metadata:
      labels:
        app: nginx-2
    spec:
      containers:
      - name: nginx
        image: nginx:stable-alpine
        command: ["/bin/sh", "-c", "mkdir /usr/share/nginx/html/v2;echo 'hello nginx-2'>/usr/share/nginx/html/v2/index.html;exec nginx -g 'daemon off;'"]
        ports:
        - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: nginx1-svc
spec:
  ports:
  - port: 80
    targetPort: 80
    protocol: TCP
    name: http
  selector:
    app: nginx-1
---
apiVersion: v1
kind: Service
metadata:
  name: nginx2-svc
spec:
  ports:
  - port: 80
    targetPort: 80
    protocol: TCP
    name: http
  selector:
    app: nginx-2
```

## 验证服务

```bash
kubectl -n gateway-demo apply -f example-nginx.yaml
kubectl -n gateway-demo get pods,svc
kubectl -n gateway-demo port-forward svc/nginx1-svc 18080:80
```

在另一个终端运行 `curl -fsS http://127.0.0.1:18080/v1/`，应看到 `hello nginx-1`。停止转发后替换为 `nginx2-svc` 并请求 `/v2/`，预期得到 `hello nginx-2`。测试完成后，在同一命名空间用 `kubectl -n gateway-demo delete -f example-nginx.yaml` 删除本例资源。
