# Helm 安装与 Chart 管理

## 一、快速安装

先通过 [Helm 官方安装说明](https://helm.sh/docs/intro/install/) 选定版本、系统和 CPU 架构，核验下载包后再解压。以下重现 Linux amd64 的 v3.8.0 文件布局，其他版本替换压缩包文件名。

```bash
tar -xzf helm-v3.8.0-linux-amd64.tar.gz
install -d "$HOME/.local/bin"
install -m 0755 linux-amd64/helm "$HOME/.local/bin/helm"
export PATH="$HOME/.local/bin:$PATH"
helm version --short
```

若需要向 ChartMuseum 上传，先核对 [helm-push 插件版本](https://github.com/chartmuseum/helm-push/releases) 和 [仓库类型](chartmuseum.md)。安装客户端无需重启 Kubernetes。

## 二、Helm v3

![helmv3](../../imgs/helmv3.jpg)

![helm-v2-v3](../../imgs/helm-v2-v3.jpeg)

## 三、Helm 3 仓库与安装

### 1、确认上下文

`helm version` 检查本地客户端，`kubectl config current-context` 确认目标集群。只查仓库时不需要创建集群资源。

### 2、添加和查询 Chart 源

```bash
helm repo add goharbor https://helm.goharbor.io
helm repo update goharbor
helm repo list
helm search repo goharbor/harbor --versions
```

使用内部仓库时，把名称、地址和 CA 文件替换成实际值。私有仓库的认证信息由本机或 CI 的凭据管理工具提供。

```bash
helm repo add local https://registry.example.org/chartrepo/k8s --ca-file /path/to/ca.crt
```

### 3、迁移旧配置

老记录中出现过 `stable`、`aliyuncs`、`az`、`bitnami` 和 `emqx`。这些是本机别名，在其他机器上未必指向同一仓库。先对照 `helm repo list` 和项目文档核对来源。

### 4、核对安装条件

例如旧命令 `helm search repo tomcat` 只会查已加入的索引。查到结果后用 `helm show values 仓库名/Chart名` 核对镜像、存储和服务类型，再选择版本。以下旧版安装片段沿用当时的仓库名称。
### 5、直接从 Chart 在线安装，需要预先创建动态存储卷等。

```bash
helm install my-tomcat aliyuncs/tomcat
```

```text
NAME: my-tomcat
LAST DEPLOYED: Thu Dec  5 13:56:04 2019
NAMESPACE: default
STATUS: deployed
REVISION: 1
TEST SUITE: None
NOTES:
** Please be patient while the chart is being deployed **

1. Get the Tomcat URL by running:

** Please ensure an external IP is associated to the my-tomcat service before proceeding **
** Watch the status using: kubectl get svc --namespace default -w my-tomcat **

  export SERVICE_IP=$(kubectl get svc --namespace default my-tomcat --template "{{ range (index .status.loadBalancer.ingress 0) }}{{.}}{{ end }}")
  echo URL            : http://$SERVICE_IP/
  echo Management URL : http://$SERVICE_IP/manager

2. Login with the following credentials

  echo Username: user
  echo Password: $(kubectl get secret --namespace default my-tomcat -o jsonpath="{.data.tomcat-password}" | base64 --decode)
```

### 6、离线安装

```bash
helm pull aliyuncs/tomcat
```

解压

```bash
tar -zxvf tomcat-6.0.5.tgz 
```

```text
tomcat/Chart.yaml
tomcat/values.yaml
tomcat/templates/NOTES.txt
tomcat/templates/_helpers.tpl
tomcat/templates/deployment.yaml
tomcat/templates/ingress.yaml
tomcat/templates/pvc.yaml
tomcat/templates/secrets.yaml
tomcat/templates/svc.yaml
tomcat/.helmignore
```

修改 tomcat/values.yaml，改为 NodePort 方式，并取消动态存储卷配置。

```bash
vim tomcat/values.yaml
```

service 由 LoadBalancer 改为 NodePort：

```yaml
service:
  type: NodePort
  # HTTP Port
  port: 80
```

persistence 由 enabled: true 改为 false：

```yaml
persistence:
  enabled: false
```

离线安装 tomcat

```bash
helm install my-tomcat tomcat
```

```text
NAME: my-tomcat
LAST DEPLOYED: Thu Dec  5 14:06:40 2019
NAMESPACE: default
STATUS: deployed
REVISION: 1
TEST SUITE: None
NOTES:
** Please be patient while the chart is being deployed **

1. Get the Tomcat URL by running:

  export NODE_PORT=$(kubectl get --namespace default -o jsonpath="{.spec.ports[0].nodePort}" services aa-tomcat)
  export NODE_IP=$(kubectl get nodes --namespace default -o jsonpath="{.items[0].status.addresses[0].address}")
  echo http://$NODE_IP:$NODE_PORT/

2. Login with the following credentials

  echo Username: user
  echo Password: $(kubectl get secret --namespace default aa-tomcat -o jsonpath="{.data.tomcat-password}" | base64 --decode)
```

## 四、常用功能

### 1、创建一个 Chart 模板

```bash
helm create test
```

### 2、打包 Chart 模板

```bash
helm package test
```

### 3、查看 Chart 信息

```bash
helm show chart test-0.1.0.tgz
```

### 4、更新仓库时保留回退信息

先记录 `helm repo list` 中的原始地址，使用另一别名验证新源。按上文步骤更新索引，并确认所用的 Chart 和版本仍存在。等项目引用都迁移完再移除旧别名。

## 五、使用 harbor 作为仓库存储 Charts

[https://github.com/goharbor/harbor-helm](https://github.com/goharbor/harbor-helm)

### 1、确认 Harbor 仓库

按前文添加仓库后，用 `helm show chart goharbor/harbor` 查看 Chart 版本和应用版本。

### 2、创建命名空间 test（可以跳过）

```bash
kubectl create namespace test
```

### 3、查看当前context（可以跳过）

```bash
kubectl config current-context
```

### 4、设置 context 指定对应的 namespace，不指定使用的是 default（可以跳过）

```bash
kubectl config set-context <current-context> --namespace test
```

> 这里是因为，helm 3 开始helm 3 的执行权限和kubectl config 的权限是一致的，通过kubectl config的方式来控制helm 3 的执行权限。

### 5、可以提前拉取以下镜像（harbor-1.2.3）

```bash
docker pull goharbor/chartmuseum-photon:v0.9.0-v1.9.3
docker pull goharbor/redis-photon:v1.9.3
docker pull goharbor/clair-photon:v2.1.0-v1.9.3
docker pull goharbor/notary-server-photon:v0.6.1-v1.9.3
docker pull goharbor/notary-signer-photon:v0.6.1-v1.9.3
docker pull goharbor/harbor-registryctl:v1.9.3
docker pull goharbor/registry-photon:v2.7.1-patch-2819-2553-v1.9.3
docker pull goharbor/nginx-photon:v1.9.3
docker pull goharbor/harbor-jobservice:v1.9.3
docker pull goharbor/harbor-core:v1.9.3
docker pull goharbor/harbor-portal:v1.9.3
```

### 6.1、安装 harbor， 关闭数据卷挂载，并使用 NodePort 方式进行访问。

```bash
helm -n test install harbor goharbor/harbor \
--set persistence.enabled=false \
--set expose.type=nodePort \
--set expose.tls.enabled=false \
--set externalURL=http://<HARBOR_IP>:30002
```

参数说明：

- persistence.enabled=false 关闭存储，为了方便操作，真实使用时需要挂在存储
- expose.type=nodePort 使用 NodePort 访问
- expose.tls.enabled=false 关闭tls
- externalURL=http://<HARBOR_IP>:30002 设置登录 harbor 的外部链接

### 6.2、配置 harbor 使用  Ceph 持续存储（根据情况可选）

#### 查看已有的 storageclasses

```bash
kubectl get sc
```

```text
NAME       PROVISIONER    AGE
ceph-rbd   ceph.com/rbd   8h
```

#### 下载 harbor

```bash
helm pull goharbor/harbor
```

#### 解压

```bash
tar -zxvf harbor-1.2.3.tgz
```

#### vim harbor/values.yaml

```yaml
expose:
  type: nodePort
  tls:
    enabled: false
externalURL: http://<HARBOR_IP>:30002
persistence:
  persistentVolumeClaim:
    registry:
      # 所有 storageClass 都修改为以下内容
      storageClass: "ceph-rbd"
```

#### 部署

```bash
helm install harbor harbor/
```

### 7、准备 Harbor 项目及访问权限

在 Harbor 控制台创建私有项目 `chart_repo`。推送账号只授予该项目需要的权限，部署账号只读。以下 `chartrepo` 地址对应旧版 ChartMuseum，使用 OCI 的仓库请看后面的 registry 示例。

### 8.1、添加 repo 到 helm

```bash
helm repo add hl http://<HARBOR_IP>:30002/chartrepo/chart_repo
```

### 8.2、访问私有仓库

[Harbor 仓库配置](harbor.md) 集中记录了证书、登录和推送步骤。旧版 ChartMuseum 插件的命令与 OCI 推送方式不同，先确认服务端的仓库类型。

## 六、其他

### 1、helm hub

[Artifact Hub](https://artifacthub.io/)

### 2、helm 官网

[https://v3.helm.sh/docs/](https://v3.helm.sh/docs/)

### 3、通过 curl 创建仓库

```bash
curl -u "user:password" -H "Content-Type: application/json" -X POST -d '{"project_name": "test", "public": true}' https://<HARBOR_IP>:5000/api/v2.0/projects -k
```

### 4、registry相关操作

1.登录

```bash
helm registry login my.harbor.com:5000 --username user --password password --insecure
```

2.打包、推送

```bash
helm package template
```

```bash
helm push template-1.0.0.tgz oci://my.harbor.com:5000/test --insecure-skip-tls-verify
```

3.拉取

```bash
helm pull oci://my.harbor.com:5000/test/template --version 1.0.0
```

### 5、部署

```bash
helm upgrade --install --create-namespace \
-n hl \
--set-json 'image={"repository":"gradiant/jupyter","tag":"6.0.3"}' \
--set replicaCount=1 \
--set-json 'resources={"requests":{"cpu":"100m","memory":"128Mi"},"limits":{"cpu":"100m","memory":"128Mi"}}' \
--set-json 'containerPorts=[{"name":"http","port":80}]' \
--set-json 'service={"type":"ClusterIP","ports":[{"name":"http","port":80,"targetPort":"http"}]}' \
--set-json 'ingress={"enabled":true,"hosts":[{"host":"hl.test.ingress","paths":[{"path":"/","port":80}]}]}' \
hl \
oci://my.harbor.com:5000/test/template --version 1.0.0
```

```bash
helm pull oci://my.harbor.com:5000/test/gradiant/jupyter --version 6.0.3
helm upgrade --install -n <NAMESPACE> sagflow .
helm install -n <NAMESPACE> -f values.yaml jupyter jupyter-6.0.3.tgz
```
