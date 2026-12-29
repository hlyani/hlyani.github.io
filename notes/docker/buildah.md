# Buildah 编译与镜像构建

先在同一账号下比较 `buildah info` 和 `buildah images`。普通用户与 root 可能使用不同的存储目录，切换用户后看不到镜像时先检查这里。构建基础文件系统见 [debootstrap](debootstrap.md)，与 BuildKit/nerdctl 的构建方式对比见 [BuildKit 与 nerdctl 构建镜像](buildkit.md)。

## 一、编译部署

### 1、拉取代码

```bash
# 内部 GitLab 镜像仓库；上游源码为 https://github.com/containers/buildah
git clone https://<内部GitLab>/wuhan/container/buildah
```

### 2、安装依赖

```bash
apt install -y pkg-config libgpgme-dev libseccomp-dev libdevmapper-dev
```

```bash
go get github.com/sbinet/go-python
```

### 3、构建

```bash
cd buildah
git checkout v1.18.0
make
```

### 4、复制配置文件

```bash
mkdir /etc/containers/
cp docs/samples/registries.conf /etc/containers/
cp tests/policy.json /etc/containers/

cp ./vendor/github.com/containers/storage/storage.conf /etc/containers/
```

### 5、部署网络插件

```bash
git clone https://ghproxy.com/https://github.com/containernetworking/plugins
cd ./plugins; ./build_linux.sh 
mkdir -p /opt/cni/bin
install -v ./bin/* /opt/cni/bin
```

### 6、安装buildah

```bash
make install
```

或

```bash
cp bin/buildah /usr/local/bin/buildah
chmod 755 /usr/local/bin/buildah
```

## 二、使用

### 1、根据Dockerfile构建镜像

```bash
buildah bud -t test
```

### 2、推送镜像

```bash
buildah push --tls-verify=false --creds <用户名>:<密码> <registry-host>:3000/test/test:latest
```

### 3、挂载已有镜像并修改、重新生成镜像

```bash
mycontainer=$(buildah from localhost/test)
buildah mount $mycontainer

buildah commit $mycontainer containers-storage:myecho2
```

### 4、查看容器

> 1）在构建容器镜像时的临时容器
>
> 2）mount后的容器

```bash
buildah containers
```

### 5、修改镜像

```bash
buildah copy myecho-working-container-2 newecho /usr/local/bin
buildah config --entrypoint "/bin/sh -c /usr/local/bin/newecho" myecho-working-container-2
buildah run myecho-working-container-2 -- sh -c '/usr/local/bin/newecho'
buildah commit myecho-working-container-2 containers-storage:mynewecho
```

### 6、基于scratch构建

```bash
buildah from scratch
```

## 三、其他

```makefile
install -D -m0755 bin/buildah $(DESTDIR)/$(BINDIR)/buildah
$(MAKE) -C docs install

#install -D -m0755 bin/buildah //usr/local/bin/buildah
#make -C docs install
```
