# ChartMuseum 仓库管理

ChartMuseum 的 HTTP 仓库依赖 `index.yaml`。推送后先刷新本地索引，再核对 Chart 名称和版本。仓库地址若以 `oci://` 开头，应使用 [Helm 的 OCI 操作](helm.md)。

[chartmuseum github](https://github.com/helm/chartmuseum)

## 一、安装 chartmuseum

### 1、添加 helm 源

> stable 仓库已归档，仅作历史记录；新部署建议直接用 ChartMuseum 官方镜像或 OCI 方式。

```bash
helm repo add stable https://charts.helm.sh/stable
```

### 2、拉取 chart 包

```bash
helm pull stable/chartmuseum --untar
```

### 3、修改配置

```bash
vim chartmuseum/values.yaml
```

```yaml
env:
  open:
    DISABLE_API: false   # 允许通过 API 上传/删除
service:
  type: NodePort
```

### 4、部署

```bash
helm install chartmuseum ./chartmuseum
```

## 二、通过 helm 添加使用

```bash
helm repo add chartmuseum http://localhost:8080
```

```bash
helm search repo chartmuseum
```

```bash
helm install mychart chartmuseum/mychart
```

> HTTP 仓库推送需要 [helm-push 插件](https://github.com/chartmuseum/helm-push)；原生 `helm push` 仅支持 OCI 仓库，见 [Helm 安装与 Chart 管理](helm.md)。

```bash
helm push mychart/ chartmuseum
```

## 三、通过 curl 命令，进行 CRUD 操作

### 1、查看仓库信息

```bash
curl http://localhost:8080/index.yaml
```

### 2、查看所有软件

```bash
curl http://localhost:8080/api/charts
```

### 3、查看某个软件的所有版本信息

```bash
curl http://localhost:8080/api/charts/nginx
```

### 4、查看某个软件的具体版本的信息

```bash
curl http://localhost:8080/api/charts/nginx/5.1.5
```

### 5、下载软件包

```bash
curl -O http://localhost:8080/charts/nginx-5.1.5.tgz
```

### 6、上传软件包到仓库

```bash
curl --data-binary "@rancher-2.5.1.tgz" http://localhost:8080/api/charts

curl -X POST -k --data-binary "@mychart-1.0-0.1.1.tgz" localhost:8080/api/charts
```

### 7、删除仓库中的软件

```bash
curl -X DELETE http://localhost:8080/api/charts/nginx/5.1.5
```

Harbor 镜像仓库 API（更新仓库描述、查询镜像信息）见 [Harbor 镜像与 Helm Chart](harbor.md)。
