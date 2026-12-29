# K3s 安装与使用

已有可用二进制时从安装步骤开始，自行修改源码才需要 [编译 K3s](k3s_make.md)。服务启动后用 `sudo k3s kubectl get nodes -o wide` 检查节点地址和 Ready 状态。

## 一、安装

### 1、安装

```bash
curl -sfL https://get.k3s.io | sh -

cat /var/lib/rancher/k3s/server/node-token
curl -sfL https://get.k3s.io | K3S_URL=https://myserver:6443 K3S_TOKEN=XXX sh -
```

> 国内安装：
>
> server:
>
> 	curl -sfL http://rancher-mirror.cnrancher.com/k3s/k3s-install.sh | INSTALL_K3S_MIRROR=cn sh -
>
> node:
>
> ```
> curl -sfL http://rancher-mirror.cnrancher.com/k3s/k3s-install.sh | INSTALL_K3S_MIRROR=cn K3S_URL=https://myserver:6443 K3S_TOKEN=mynodetoken sh -
> ```

### 2、k3s 安装配置 helm

```bash
curl https://raw.githubusercontent.com/helm/helm/master/scripts/get-helm-3 | bash

cp /etc/rancher/k3s/k3s.yaml $HOME/.kube/config
# 或不复制文件，改用环境变量
export KUBECONFIG=/etc/rancher/k3s/k3s.yaml

helm ls
helm repo add aliyuncs https://apphub.aliyuncs.com
helm repo add bitnami https://charts.bitnami.com/bitnami
```

### 3、修改k3s使用本地仓库

```bash
vim /etc/hosts
# <REGISTRY_IP> local.com

scp -r <REGISTRY_IP>:/etc/docker/certs.d/local.com /etc/docker/certs.d/
```

`/etc/rancher/k3s/registries.yaml`：

```yaml
mirrors:
  local.com:
    endpoint:
      - "https://local.com"
configs:
  "local.com":
    auth:
      username: <REGISTRY_USER>
      password: <REGISTRY_PASSWORD>
    tls:
      cert_file: /etc/docker/certs.d/local.com/local.com.cert
      key_file: /etc/docker/certs.d/local.com/local.com.key
      ca_file: /etc/docker/certs.d/local.com/ca.crt
```

### 4、k3s 可配置环境变量

| Environment Variable            | Description                                                  |
| ------------------------------- | ------------------------------------------------------------ |
| `INSTALL_K3S_SKIP_DOWNLOAD`     | 如果设置为 "true "将不会下载 K3s 的哈希值或二进制。          |
| `INSTALL_K3S_SYMLINK`           | 默认情况下，如果路径中不存在命令，将为 kubectl、crictl 和 ctr 二进制文件创建符号链接。如果设置为'skip'将不会创建符号链接，而'force'将覆盖。 |
| `INSTALL_K3S_SKIP_ENABLE`       | 如果设置为 "true"，将不启用或启动 K3s 服务。                 |
| `INSTALL_K3S_SKIP_START`        | 如果设置为 "true "将不会启动 K3s 服务。                      |
| `INSTALL_K3S_VERSION`           | 从 Github 下载 K3s 的版本。如果没有指定，将尝试从"stable"频道下载。 |
| `INSTALL_K3S_BIN_DIR`           | 安装 K3s 二进制文件、链接和卸载脚本的目录，或者使用`/usr/local/bin`作为默认目录。 |
| `INSTALL_K3S_BIN_DIR_READ_ONLY` | 如果设置为 true 将不会把文件写入`INSTALL_K3S_BIN_DIR`，强制设置`INSTALL_K3S_SKIP_DOWNLOAD=true`。 |
| `INSTALL_K3S_SYSTEMD_DIR`       | 安装 systemd 服务和环境文件的目录，或者使用`/etc/systemd/system`作为默认目录。 |
| `INSTALL_K3S_EXEC`              | 带有标志的命令，用于在服务中启动 K3s。如果未指定命令，并且设置了`K3S_URL`，它将默认为“agent”。如果未设置`K3S_URL`，它将默认为“server”。要获得帮助，请参考[此示例。](https://docs.rancher.cn/docs/k3s/installation/install-options/how-to-flags/_index#示例-b-install_k3s_exec) |
| `INSTALL_K3S_NAME`              | 要创建的 systemd 服务名称，如果以服务器方式运行 k3s，则默认为'k3s'；如果以 agent 方式运行 k3s，则默认为'k3s-agent'。如果指定了服务名，则服务名将以'k3s-'为前缀。 |
| `INSTALL_K3S_TYPE`              | 要创建的 systemd 服务类型，如果没有指定，将从 K3s exec 命令中默认。 |
| `INSTALL_K3S_CHANNEL_URL`       | 用于获取 K3s 下载网址的频道 URL。默认为https://update.k3s.io/v1-release/channels 。 |
| `INSTALL_K3S_CHANNEL`           | 用于获取 K3s 下载 URL 的通道。默认值为 "stable"。选项包括：`stable`, `latest`, `testing`。 |

## 二、集群安装

### 1、下载 install 脚本

```bash
curl -sfL https://get.k3s.io -o install.sh
```

### 2、准备 k3s、离线镜像

按同一个 K3s 发行版本、CPU 架构准备二进制、离线镜像归档、安装脚本及校验文件。逐台核对校验值，确认后续步骤所用的路径和文件名与下载结果一致。

### 3、server 安装

> `--docker` 为旧版选项（需预装 Docker），新版 k3s 已弃用，默认使用内置 containerd。

```bash
vim install.sh
# 在脚本中设置：
INSTALL_K3S_SKIP_DOWNLOAD=true
INSTALL_K3S_EXEC="--docker"
cp k3s /usr/local/bin/
mkdir -p /var/lib/rancher/k3s/agent/images/
cp k3s-airgap-images-amd64.tar /var/lib/rancher/k3s/agent/images/
```

```bash
./install.sh
```

### 4、agent 安装

```bash
# 从 server 获取 token
cat /var/lib/rancher/k3s/server/node-token
```

```bash
vim install.sh
# 在脚本中设置：
export K3S_URL="https://node1:6443"
export K3S_TOKEN="${K3S_TOKEN:?请设置节点令牌}"
INSTALL_K3S_SKIP_DOWNLOAD=true
INSTALL_K3S_EXEC="--docker"
cp k3s /usr/local/bin/
mkdir -p /var/lib/rancher/k3s/agent/images/
cp k3s-airgap-images-amd64.tar /var/lib/rancher/k3s/agent/images/
```

```bash
./install.sh
```

## 三、使用

### 1、k3s 二进制文件启动

```bash
k3s server &
# Kubeconfig is written to /etc/rancher/k3s/k3s.yaml
k3s kubectl get node

# On a different node run the below. NODE_TOKEN comes from /var/lib/rancher/k3s/server/node-token
# on your server
k3s agent --server https://myserver:6443 --token ${NODE_TOKEN}
```

### 2、常用命令

> crictl: CRI 的 CLI 工具
>
> ctr: containerd 本身的 CLI 工具

```bash
k3s kubectl get nodes
k3s kubectl get all -A

crictl ps
crictl images
crictl pull rancher/rancher-agent:v2.4.8

# 清理未使用镜像
crictl rmi --prune

ctr images ls
ctr c ls
ctr image import busybox.tar

# 镜像标记tag
ctr -n k8s.io i tag registry.example.com/hello:latest registry.example.com/hello:second

# 删除镜像
ctr -n k8s.io i rm registry.example.com/hello:latest

# 拉取镜像
ctr -n k8s.io i pull -k registry.example.com/hello:latest

# 推送镜像
ctr -n k8s.io i push -k registry.example.com/hello:latest

# 导出镜像
ctr -n k8s.io i export hello.tar registry.example.com/hello:latest

# 导入镜像
ctr -n k8s.io i import hello.tar 

# 不支持 build,commit 镜像

# 查看容器相关操作
ctr c 

# 运行容器
  ctr -n k8s.io run --null-io --net-host -d \
    --env PASSWORD=$drone_password \
    --mount type=bind,src=/etc,dst=/host-etc,options=rbind:rw \
    --mount type=bind,src=/root/.kube,dst=/root/.kube,options=rbind:rw \
    $image sysreport bash /sysreport/run.sh
```

参数说明：`--null-io` 将容器内标准输出重定向到 /dev/null；`--net-host` 使用主机网络；`-d` 在 task 启动后立即返回 shell，不加则等待并接入容器输入输出。

```bash
# K3s worker 节点的角色默认为none
kubectl label node ${node} node-role.kubernetes.io/worker=worker
```

## 四、其他

### 1、ctr 访问 k3s crictl 资源

```bash
ctr -a "/run/k3s/containerd/containerd.sock" -namespace k8s.io i ls
```

### 2、使用 kubectl / helm 从外部访问集群

> 将 /etc/rancher/k3s/k3s.yaml 复制到集群外部的计算机上的~/.kube/config。然后用 K3s 服务器的 IP 或名称替换 "localhost"。

```bash
export KUBECONFIG=/etc/rancher/k3s/k3s.yaml
kubectl get pods --all-namespaces
helm ls --all-namespaces
```

```bash
kubectl --kubeconfig /etc/rancher/k3s/k3s.yaml get pods --all-namespaces
helm --kubeconfig /etc/rancher/k3s/k3s.yaml ls --all-namespaces
```

### 3、curl 请求 kubernetes api

> 1.24 起不再自动为 ServiceAccount 生成 token Secret，可用 `kubectl create token <serviceaccount>` 获取短期令牌。

```bash
kubectl get secrets
kubectl describe secrets default-token-l28jq
curl --insecure https://<K3S_SERVER_IP>:6443/api --header "Authorization: bearer $token"
```

### 4、k3s-killall.sh

> 要停止所有的 k3s 容器并重置容器的状态，可以使用k3s-killall.sh脚本。
>
> killall 脚本清理容器、k3s 目录和网络组件，同时也删除了 iptables 链和所有相关规则。集群数据不会被删除。

### 5、k3s-uninstall.sh

> 全部删除完，包括配置和数据。

### 6、设置私有仓库

#### 1）k3s

```bash
cat >> /etc/rancher/k3s/registries.yaml <<EOF
mirrors:
  "<REGISTRY_IP>:3000":
    endpoint:
      - "http://<REGISTRY_IP>:3000"
EOF
systemctl restart k3s
```

生成的 containerd 配置（containerd 1.x 格式）：

```text
cat /var/lib/rancher/k3s/agent/etc/containerd/config.toml
...
[plugins.cri.registry.mirrors]

[plugins.cri.registry.mirrors."<REGISTRY_IP>:3000"]
  endpoint = ["http://<REGISTRY_IP>:3000"]

[plugins.cri.registry.mirrors."registry.example.com:5000"]
  endpoint = ["http://<REGISTRY_IP>:3000"]
...
```

#### 2)、docker

```json
{
 "insecure-registries":  ["<REGISTRY_IP>:3000"]
}
```

#### 3)、containerd

> 以下为 containerd 1.x 的配置格式；2.x 配置结构不同，mirrors 写法已弃用，可改用 `/etc/containerd/certs.d`  hosts 配置。

```bash
containerd config default > /etc/containerd/config.toml 
```

```toml
# /etc/containerd/config.toml
[plugins.cri.registry.mirrors]

[plugins.cri.registry.mirrors."<REGISTRY_IP>:3000"]
  endpoint = ["http://<REGISTRY_IP>:3000"]
```

```bash
systemctl restart containerd.service
```

## 五、k3s证书有效期

[https://kingsd.top/2022/04/07/k3s-custom-ca/](https://kingsd.top/2022/04/07/k3s-custom-ca/)

### 1、创建100年有效期CA证书

```bash
mkdir -p /var/lib/rancher/k3s/server/tls
cd /var/lib/rancher/k3s/server/tls
openssl genrsa -out client-ca.key 2048
openssl genrsa -out server-ca.key 2048
openssl genrsa -out request-header-ca.key 2048
openssl req -x509 -new -nodes -key client-ca.key -sha256 -days 36500 -out client-ca.crt -addext keyUsage=critical,digitalSignature,keyEncipherment,keyCertSign -subj '/CN=k3s-client-ca'
openssl req -x509 -new -nodes -key server-ca.key -sha256 -days 36500 -out server-ca.crt -addext keyUsage=critical,digitalSignature,keyEncipherment,keyCertSign -subj '/CN=k3s-server-ca'
openssl req -x509 -new -nodes -key request-header-ca.key -sha256 -days 36500 -out request-header-ca.crt -addext keyUsage=critical,digitalSignature,keyEncipherment,keyCertSign -subj '/CN=k3s-request-header-ca'
```

### 2、使用自签名CA证书启动k3s

> 因为已经在 /var/lib/rancher/k3s/server/tls 创建了CA证书，所以当启动k3s时，将使用已创建的CA颁发证书。
>
> 直接安装k3s

```bash
curl -sfL https://get.k3s.io | INSTALL_K3S_CHANNEL=v1.21  sh -
```

### 3、查看证书有效期

```bash
cd /var/lib/rancher/k3s/server/tls

for i in `ls /var/lib/rancher/k3s/server/tls/*.crt`; do echo $i; openssl x509 -enddate -noout -in $i; done
```

```text
/var/lib/rancher/k3s/server/tls/client-admin.crt
notAfter=Apr  7 02:50:31 2023 GMT
/var/lib/rancher/k3s/server/tls/client-auth-proxy.crt
notAfter=Apr  7 02:50:31 2023 GMT
/var/lib/rancher/k3s/server/tls/client-ca.crt
notAfter=Mar 14 02:49:24 2122 GMT
/var/lib/rancher/k3s/server/tls/client-controller.crt
notAfter=Apr  7 02:50:31 2023 GMT
/var/lib/rancher/k3s/server/tls/client-k3s-cloud-controller.crt
notAfter=Apr  7 02:50:31 2023 GMT
/var/lib/rancher/k3s/server/tls/client-k3s-controller.crt
notAfter=Apr  7 02:50:31 2023 GMT
/var/lib/rancher/k3s/server/tls/client-kube-apiserver.crt
notAfter=Apr  7 02:50:31 2023 GMT
/var/lib/rancher/k3s/server/tls/client-kube-proxy.crt
notAfter=Apr  7 02:50:31 2023 GMT
/var/lib/rancher/k3s/server/tls/client-scheduler.crt
notAfter=Apr  7 02:50:31 2023 GMT
/var/lib/rancher/k3s/server/tls/request-header-ca.crt
notAfter=Mar 14 02:49:24 2122 GMT
/var/lib/rancher/k3s/server/tls/server-ca.crt
notAfter=Mar 14 02:49:24 2122 GMT
/var/lib/rancher/k3s/server/tls/serving-kube-apiserver.crt
notAfter=Apr  7 02:50:31 2023 GMT
```

```bash
kubectl get secret -n kube-system k3s-serving -o jsonpath='{.data.tls\.crt}' | base64 -d | openssl x509 -noout -text | grep Not
```

```text
            Not Before: Apr  7 02:49:24 2022 GMT
            Not After : Apr  7 02:50:31 2023 GMT
```

> 从结果可以看到，CA证书的有效期已经变成100年，其他客户端证书的有效期依然是1年

### 4、模拟证书过期，轮换证书

> 将服务器时间调整为50年后

```bash
~# timedatectl set-ntp no
~# date -s 20720407
```

```text
Thu Apr  7 00:00:00 CST 2072
~# date
Thu Apr  7 00:00:00 CST 2072
```

> 重启k3s，触发证书轮换

```bash
service k3s restart
```

> 证书轮换后，再次 查询证书的有效期

```bash
for i in `ls /var/lib/rancher/k3s/server/tls/*.crt`; do echo $i; openssl x509 -enddate -noout -in $i; done
```

```text
/var/lib/rancher/k3s/server/tls/client-admin.crt
notAfter=Apr  6 16:00:41 2073 GMT
/var/lib/rancher/k3s/server/tls/client-auth-proxy.crt
notAfter=Apr  6 16:00:41 2073 GMT
/var/lib/rancher/k3s/server/tls/client-ca.crt
notAfter=Mar 14 02:49:24 2122 GMT
/var/lib/rancher/k3s/server/tls/client-controller.crt
notAfter=Apr  6 16:00:41 2073 GMT
/var/lib/rancher/k3s/server/tls/client-k3s-cloud-controller.crt
notAfter=Apr  6 16:00:41 2073 GMT
/var/lib/rancher/k3s/server/tls/client-k3s-controller.crt
notAfter=Apr  6 16:00:41 2073 GMT
/var/lib/rancher/k3s/server/tls/client-kube-apiserver.crt
notAfter=Apr  6 16:00:41 2073 GMT
/var/lib/rancher/k3s/server/tls/client-kube-proxy.crt
notAfter=Apr  6 16:00:41 2073 GMT
/var/lib/rancher/k3s/server/tls/client-scheduler.crt
notAfter=Apr  6 16:00:41 2073 GMT
/var/lib/rancher/k3s/server/tls/request-header-ca.crt
notAfter=Mar 14 02:49:24 2122 GMT
/var/lib/rancher/k3s/server/tls/server-ca.crt
notAfter=Mar 14 02:49:24 2122 GMT
/var/lib/rancher/k3s/server/tls/serving-kube-apiserver.crt
notAfter=Apr  6 16:00:41 2073 GMT
```

```bash
kubectl get secret -n kube-system k3s-serving -o jsonpath='{.data.tls\.crt}' | base64 -d | openssl x509 -noout -text | grep Not
```

```text
            Not Before: Apr  7 02:49:24 2022 GMT
            Not After : Apr  6 16:01:11 2073 GMT
```

```bash
kubectl get nodes
```

```text
NAME    STATUS   ROLES                  AGE   VERSION
dev-1   Ready    control-plane,master   50y   v1.21.11+k3s1
```

> k3s 服务重启后，会自动轮换k3s证书。从以上结果可以看到k3s的证书已经更新到2073年，已经突破了k3s默认生成CA的10年有限期，证明自签名的CA已经生效，客户端证书是由自签名CA颁发

### 5、后记

> 通过使用自签名CA的形式来延长CA证书的有效期，其他客户端证书有效期依然为1年，因此还需要在证书已经过期或剩余的时间不足90天时重启k3s来触发客户端证书轮换。

## 六、FAQ

> error: failed to run Kubelet: failed to create kubelet: misconfiguration: **kubelet cgroup driver: "cgroupfs" is different from docker cgroup driver: "systemd"**

>"Failed to run kubelet" err="failed to run Kubelet: misconfiguration: kubelet cgroup driver: \"cgroupfs\" is different from docker cgroup driver: \"systemd\""

推荐把两者统一为 systemd（kubelet 配置 `cgroupDriver: systemd`）。下面是当时把 Docker 改回 cgroupfs 以匹配 kubelet 的记录：

```bash
vim /etc/systemd/system/docker.service.d/docker-options.conf
...
--exec-opt native.cgroupdriver=cgroupfs
...
```

或

```json
{
    "exec-opts": ["native.cgroupdriver=cgroupfs"]
}
```

> {"exec-opts": ["native.cgroupdriver=systemd"]}
