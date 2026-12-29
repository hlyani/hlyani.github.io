# Docker Registry 私有仓库

只需托管镜像时可用 Registry。需要项目、用户和权限管理时参看 [Harbor](harbor.md)。检查 `/v2/` 时，收到 401 及认证挑战说明已到达认证入口，需与 DNS 或 TLS 连接错误分开排查。

## 一、docker registry

### 1、拉取registry镜像

```bash
docker pull registry
```

### 2、启动registry镜像

```bash
docker run -d --name registry -p 4000:5000 --restart=always -v /opt/registry/:/var/lib/registry registry:latest
```

### 3、测试，拉取busybox镜像，push到registry中

```bash
docker pull busybox
docker tag busybox 127.0.0.1:4000/busybox
docker push 127.0.0.1:4000/busybox
```

### 4、查看registry仓库

[registry api](https://docs.docker.com/registry/spec/api/#detail)

```bash
curl http://127.0.0.1:4000/v2/_catalog

curl http://127.0.0.1:4000/v2/contrail-agent-u14.04/tags/list

curl http://127.0.0.1:4000/v2/kolla/centos-source-nova-api/tags/list

curl http://127.0.0.1:4000/v2/flannel/manifests/latest
```

### 5、配置docker registry

```bash
tee /etc/docker/daemon.json <<-'EOF'
{
  "insecure-registries": ["127.0.0.1:4000"]
}
EOF

systemctl daemon-reload
systemctl restart docker
```

### 6、打包registry镜像文件

```bash
tar -zcvf  registry-20190618.tar.gz /opt/registry/
```

### 7、再次使用

```bash
tar -zxvf registry-20190618.tar.gz -C /opt/

docker run -d --name registry -p 4000:5000 --restart=always -v /opt/registry/:/var/lib/registry registry:latest
```

## 二、docker harbor

这是 Harbor 1.5 的安装记录。其他版本请参考 [Harbor 文档](https://goharbor.io/docs/) 和[证书配置示例](harbor.md)。

### 1、安装docker、docker-compose

```bash
yum -y install yum-utils device-mapper-persistent-data lvm2
yum-config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
yum -y install docker-ce
systemctl start docker
systemctl enable docker
curl -L https://github.com/docker/compose/releases/download/1.22.0/docker-compose-$(uname -s)-$(uname -m) -o /usr/local/bin/docker-compose
chmod +x /usr/local/bin/docker-compose
```

### 2、下载harbor-offline-installer-v1.5.2.tgz

```bash
tar -xvf harbor-offline-installer-v1.5.2.tgz
cd harbor
```

### 3、编辑配置文件 harbor.cfg

```ini
hostname = <harbor-host>
customize_crt = off
harbor_admin_password = <管理员密码>
```

### 4、安装

```bash
./install.sh
```

### 5、使用

[Harbor 镜像与 Chart 管理](harbor.md)

```text
浏览器登录 <harbor-host>

创建公开项目 test

客户端配置
tee /etc/docker/daemon.json <<-'EOF'
{
  "insecure-registries": ["<harbor-host>"]
}
EOF

systemctl daemon-reload
systemctl restart docker

push image 先 login
```
