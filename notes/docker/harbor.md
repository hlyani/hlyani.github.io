# Harbor 镜像与 Helm Chart

上传失败先按域名解析、证书信任、项目权限的顺序排查。用完整引用 `仓库域名/项目/镜像:标签` 做一次小镜像往返测试，核对推送和拉取的摘要。Chart 见 [Helm](helm.md)。

## 1、安装 Docker 与 Compose

先按 [Docker 安装说明](docker.md) 与 [Compose 配置](docker_compose.md) 验证容器运行环境。本页保留 Harbor 2.0 早期部署记录，具体要求以 [Harbor 文档](https://goharbor.io/docs/) 的对应版本为准。

## 2、下载 harbor

[https://github.com/goharbor/harbor](https://github.com/goharbor/harbor)

```bash
wget https://github.com/goharbor/harbor/releases/download/v2.0.0-rc2/harbor-offline-installer-v2.0.0-rc2.tgz
```

## 3、生成 CA 证书

### 1、生成私钥

```bash
openssl genrsa -out ca.key 4096
```

### 2、生成证书

```bash
openssl req -x509 -new -nodes -sha512 -days 3650 \
 -subj "/C=CN/ST=Chengdu/L=Chengdu/O=example/OU=Personal/CN=local.com" \
 -key ca.key \
 -out ca.crt
```

## 4、生成 server 端证书

### 1、生成私钥

```bash
openssl genrsa -out local.com.key 4096
```

### 2、生成证书请求文件

```bash
openssl req -sha512 -new \
    -subj "/C=CN/ST=Chengdu/L=Chengdu/O=example/OU=Personal/CN=local.com" \
    -key local.com.key \
    -out local.com.csr
```

### 3、生成 x509 v3

```bash
cat > v3.ext <<-EOF
authorityKeyIdentifier=keyid,issuer
basicConstraints=CA:FALSE
keyUsage = digitalSignature, nonRepudiation, keyEncipherment, dataEncipherment
extendedKeyUsage = serverAuth
subjectAltName = @alt_names

[alt_names]
DNS.1=local.com
DNS.2=local
DNS.3=hostname
EOF
```

### 4、使用 v3.ext 文件生成 harbor 主机证书

```bash
openssl x509 -req -sha512 -days 3650 \
    -extfile v3.ext \
    -CA ca.crt -CAkey ca.key -CAcreateserial \
    -in local.com.csr \
    -out local.com.crt
```

### 5、提供证书给harbor或docker

```bash
cp local.com.crt /data/cert/
cp local.com.key /data/cert/
```

### 6、转换 *.crt 为 *.cert， 以给 docker 使用

```bash
openssl x509 -inform PEM -in local.com.crt -out local.com.cert
```

### 7、创建文件和复制 server 端证书、key 、Ca文件到 harbor 主机上的 docker 的认证文件夹

```bash
mkdir -p /etc/docker/certs.d/local.com/
```

```bash
cp local.com.cert /etc/docker/certs.d/local.com/
cp local.com.key /etc/docker/certs.d/local.com/
cp ca.crt /etc/docker/certs.d/local.com/
```

### 8、重启 docker

```bash
systemctl restart docker
```

## 5、准备和配置 harbor 配置文件

```bash
tar -zxvf harbor-offline-installer-v2.0.0-rc2.tgz
```

```bash
cd harbor/
cp harbor.yml.tmpl harbor.yml
vim harbor.yml
```

```yaml
hostname: local.com
https:
    certificate: /etc/docker/certs.d/local.com/local.com.cert
    private_key: /etc/docker/certs.d/local.com/local.com.key
data_volume: /data
```
>将prepare中的镜像goharbor/prepare:v2.0.0 改为 goharbor/prepare:v2.0.0-dev

```bash
./prepare
```

## 6、部署harbor

```bash
./install.sh --with-chartmuseum
```

## 7、重装（如需执行）

> `down -v` 会一并删除数据卷，重装前确认数据可丢弃或已备份。

```bash
docker-compose down -v
docker-compose up -d
```

```bash
./install.sh --with-chartmuseum
```

## 8、使用

### 一、docker image

#### 1、将证书拷贝到需要使用harbor的主机

```bash
scp -r 127.0.0.1:/etc/docker/certs.d/local.com/ *.*.*.*:/etc/docker/certs.d/
```

#### 2、编辑 /etc/docker/daemon.json

已按上文配置 `certs.d` 证书时，可不再加 `insecure-registries`；两者按实际信任方式二选一。

```json
{
  "insecure-registries": ["local.com"]
}
```

#### 3、重启 docker

```bash
systemctl restart docker
```

#### 4、配置 hosts 文件

```text
127.0.0.1 local.com
```

#### 5、登录

```bash
docker login local.com
```

#### 6、使用

```bash
for i in `docker images|egrep -v '9001|none|REPOSITORY'|awk '{print $1":"$2}'`;do docker tag $i "local.com/stx/"$i;done
```

```bash
for i in `docker images|grep local.com|awk '{print $1":"$2}'`;do docker push $i;done
```

### 二、Helm Chart

**OCI 仓库**。下面以已存在的 `charts` 项目为例。先将公有 CA 或内部 CA 加入客户端信任，使用有项目写权限的账号。将登录密码从环境变量送给标准输入。

```bash
printf '%s' "$HARBOR_PASSWORD" | helm registry login harbor.example.com --username "$HARBOR_USER" --password-stdin
helm package ./mychart
helm push mychart-0.1.0.tgz oci://harbor.example.com/charts
helm pull oci://harbor.example.com/charts/mychart --version 0.1.0
helm registry logout harbor.example.com
```

[Helm OCI 文档](https://helm.sh/docs/topics/registries/)。包名和版本来自 `Chart.yaml`。

**旧版 ChartMuseum**。只有启用了此组件时才使用下面的仓库接口。先准备对应的 CA 证书，私有仓库使用有权限的凭据。

```bash
helm repo add local https://harbor.example.com/chartrepo/project --ca-file ca.crt --username <用户名> --password <密码>
helm repo update
helm pull local/nginx
```

推送到旧版仓库可参考 [ChartMuseum](chartmuseum.md) 和 [helm-push 插件](https://github.com/chartmuseum/helm-push)。

安装时不再携带仓库凭据参数（`--ca-file`、`--username`、`--password` 属于 `helm repo add`）：

```bash
helm install my-nginx local/nginx --version 6.0.1
```

### 三、Harbor API

更新仓库描述与查询镜像信息（v2.0 API）：

```bash
curl -X PUT -u <HARBOR_USER>:<HARBOR_PASSWORD> -H 'accept: application/json' -H 'Content-Type: application/json' -d '{"description": "<描述>"}' http://<HARBOR_IP>:3000/api/v2.0/projects/ai/repositories/detection
```

```bash
curl -X GET -u <HARBOR_USER>:<HARBOR_PASSWORD> http://<HARBOR_IP>:3000/api/v2.0/projects/ai/repositories/detection |jq
```

## 9、忘记密码

### 1、运行harbor-db容器

```bash
docker exec -it harbor-db bash
```

### 2、进入数据库并选择表

```bash
psql -U postgres -d registry
```

### 3、查看用户信息

```sql
select * from harbor_user;
```

```text
admin     |       | <password-hash> | system admin   | admin user     | f       |            | <salt> | t             | 2020-07-01 09:48:17.048602 | 2020-07-01 09:48:20.272419 | sha256
```

### 4、更新密码（当前harbor版本v2.0.0）

> 示例将 admin 的密码重置为 <新密码>。salt 与 password 哈希必须按 Harbor 的算法配套生成（表中最后一列标记为 sha256），照抄他人哈希无法登录。

```sql
update harbor_user set salt='<salt>', password='<password-hash>' where user_id = 1;
```

> 可删除data/database内所有内容，重新部署，获取harbor_user表的相关字段
