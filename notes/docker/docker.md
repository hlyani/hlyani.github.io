# Docker 安装与操作

常见问题可直接查看[磁盘空间不足](#40磁盘空间不足)和[容器反复退出](#41容器反复退出与存储错误)。多服务部署见 [Docker Compose](docker_compose.md)。

## 一、常用

### 1、安装 Docker Engine

按 [Docker Engine 安装文档](https://docs.docker.com/engine/install/) 选择发行版和架构。安装后检查客户端、服务端、存储驱动和可用空间。

```bash
docker --version
docker info
```

> install buildx

```bash
mkdir -p ~/.docker/cli-plugins
curl -sL https://github.com/docker/buildx/releases/download/v0.21.2/buildx-v0.21.2.linux-amd64 -o ~/.docker/cli-plugins/docker-buildx
chmod +x ~/.docker/cli-plugins/docker-buildx

docker buildx version
```

### 2、二进制安装

```bash
wget https://download.docker.com/linux/static/stable/aarch64/docker-20.10.8.tgz

#wget https://download.docker.com/linux/static/stable/x86_64/docker-20.10.8.tgz

tar -zxvf docker-20.10.8.tgz
cp docker/* /usr/bin/
dockerd &
```

> cat /etc/systemd/system/docker.service

```ini
[Unit]
Description=Docker Application Container Engine
Documentation=https://docs.docker.com
After=network-online.target docker.socket
Wants=network-online.target
Requires=docker.socket

[Service]
Type=notify
# the default is not to use systemd for cgroups because the delegate issues still
# exists and systemd currently does not support the cgroup feature set required
# for containers run by docker
ExecStart=/usr/bin/dockerd -H fd://
ExecReload=/bin/kill -s HUP $MAINPID
LimitNOFILE=1048576
# Having non-zero Limit*s causes performance problems due to accounting overhead
# in the kernel. We recommend using cgroups to do container-local accounting.
LimitNPROC=infinity
LimitCORE=infinity
# Uncomment TasksMax if your systemd version supports it.
# Only systemd 226 and above support this version.
#TasksMax=infinity
TimeoutStartSec=0
# set delegate yes so that systemd does not reset the cgroups of docker containers
Delegate=yes
# kill only the docker process, not all processes in the cgroup
KillMode=process
# restart the docker process if it exits prematurely
Restart=on-failure
StartLimitBurst=3
StartLimitInterval=60s

[Install]
WantedBy=multi-user.target
```

> cat /etc/systemd/system/docker.socket

```ini
[Unit]
Description=Docker Socket for the API
PartOf=docker.service

[Socket]
ListenStream=/var/run/docker.sock
SocketMode=0660
SocketUser=root
SocketGroup=docker

[Install]
WantedBy=sockets.target
```

### 3、导入、导出镜像

```bash
docker save registry:latest > registry.tar.gz
docker save -o registry.tar.gz registry:latest

docker load < registry.tar.gz
docker load -i registry.tar.gz
```

```bash
docker export <容器ID> | docker import - <镜像名>[:标签]
```

> docker-squash

[https://github.com/jwilder/docker-squash](https://github.com/jwilder/docker-squash)

```bash
docker save <image id> | sudo docker-squash -t newtag | docker load
```

### 4、启动容器

```bash
docker run -itd --name mariadb --restart=always -v /opt/mysql:/etc/mysql -p 3306:3306 -e MYSQL_ROOT_PASSWORD=<root密码> mariadb

docker run --name mariadb -e MYSQL_ROOT_PASSWORD=<root密码> -p 3306:3306 -v /tmp/my.cnf:/etc/mysql/my.cnf -d mariadb
```

### 5、使用dockerpy

```pycon
>>> import docker
>>> client = docker.DockerClient(base_url='unix://var/run/docker.sock')
```

### 6、docker update

```bash
docker update --restart=always wiki
docker update --cpu-shares 512 -m 300M abebf7571666 hopeful_morse
docker update --kernel-memory 80M test
```

### 7、查看容器ip地址、id

```bash
docker inspect -f '{{.NetworkSettings.IPAddress}}' wiki
docker inspect -f '{{.Id}}' registry
docker inspect --format '{{.Id}}' registry
```

### 8、查看全部容器id、占用空间

```bash
docker ps -qa
docker ps -as
```

### 9、保存镜像

```bash
docker commit
docker commit -a "user" -m "commit info" [CONTAINER] [imageName]:[imageTag]
docker login --username=[userName] --password=[pwd] [registryURL]
docker tag [imageID] [remoteURL]:[imageTag]
docker push [remoteURL]:[imageTag]
docker pull [remoteURL]:[imageTag]
docker diff

docker commit --change='CMD ["gunicorn", "-b", "0.0.0.0:80", "httpbin:app", "-k", "gevent"]' c24d49252bdc httpbin:test
```

> 交互式登录建议用 `docker login --username=[userName] --password-stdin [registryURL]`，避免密码进入 shell 历史。

### 10、--restart

```text
no – 默认值，如果容器挂掉不自动重启

on-failure – 当容器以非 0 码退出时重启容器,同时可接受一个可选的最大重启次数参数 (e.g. on-failure:10)

always – 不管退出码是多少都要重启
```

### 11、资源限制

```bash
# 限制内存最大使用
-m 1024m --memory-swap=1024m
# 限制容器使用CPU
--cpuset-cpus="0,1"
```

### 12、一个容器连接到另一个容器

> `--link` 为遗留特性，新部署优先使用自定义网络（见 [Docker 网络与端口映射](docker_net.md)）。

```bash
docker run -i -t --name sonar -d --link mmysql:db tpires/sonar-server sonar
```

### 13、构建自己的镜像

```bash
docker build -t <镜像名> <Dockerfile路径>
docker build -t xx/gitlab .
```

### 14、查看容器端口

```bash
docker port registry
```

### 15、查看容器进程

```bash
docker top registry
```

### 16、监控容器资源使用情况

```bash
docker stats
docker stats --no-stream
```

### 17、批量删除名字包含"none"的镜像

```bash
docker rmi $(docker images | grep "none" | awk '{print $3}')
```

### 18、查看可用命令

```bash
docker help
```

### 19、login

> 新版 CLI 已移除 `--email` 参数，直接 `docker login [registryURL]` 即可。

```bash
docker login --username=yourhubusername --email=youremail@company.com
```

### 20、删除已安装docker

```bash
yum list installed | grep docker
yum remove -y docker.x86_64
yum remove -y docker-client.x86_64
yum remove -y docker-common.x86_64
```

### 21、配置 Docker 镜像缓存

[Docker 服务代理与镜像缓存](../proxy.md) 中包含 daemon.json 示例、校验和回退方式。

### 22、使用 --volumes-from 备份

```bash
docker run --rm --volumes-from gitlab -v /backup1:/backup2 ubuntu tar cvf /backup2/gitlab-etc.tar /etc/gitlab
```

### 23、清理前确认资源归属

先按[磁盘空间不足](#40磁盘空间不足)定位占用来源。已停止的容器可能承载未导出的数据，未被挂载的卷也可能是备份。确认保留策略和恢复路径后再决定清理范围。

### 24、docker 代理

```bash
cat /etc/systemd/system/docker.service.d/http-proxy.conf
```

```ini
[Service]
Environment="HTTP_PROXY=http://proxy.server:port"
Environment="HTTPS_PROXY=http://proxy.server:port"
Environment="NO_PROXY=localhost,127.0.0.1"
```

```bash
systemctl daemon-reload
systemctl restart docker
```

### 25、使用本地仓库

```bash
vim /etc/docker/daemon.json
```

```json
{
    "insecure-registries": ["<registry-host>:30002"]
}
```

```bash
systemctl daemon-reload
systemctl restart docker
```

### 26、azk8s.cn 旧版镜像映射记录

> 用于识别历史镜像名，重新部署时需确认镜像来源。

| global                                                                     | proxy in China                                                                     | format                  | example                                                                                 |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------- | --------------------------------------------------------------------------------------- |
| [dockerhub](https://hub.docker.com/) (docker.io) | [dockerhub.azk8s.cn](http://mirror.azk8s.cn/help/docker-registry-proxy-cache.html) | `dockerhub.azk8s.cn//:` | `dockerhub.azk8s.cn/microsoft/azure-cli:2.0.61` `dockerhub.azk8s.cn/library/nginx:1.15` |
| gcr.io                                                                     | [gcr.azk8s.cn](http://mirror.azk8s.cn/help/gcr-proxy-cache.html)                   | `gcr.azk8s.cn//:`       | `gcr.azk8s.cn/google_containers/hyperkube-amd64:v1.13.5`                                |
| quay.io                                                                    | [quay.azk8s.cn](http://mirror.azk8s.cn/help/quay-proxy-cache.html)                 | `quay.azk8s.cn//:`      | `quay.azk8s.cn/deis/go-dev:v1.10.0`                                                     |

### 27、docker in docker

> 挂载宿主机 socket 的方式实为 DooD（Docker outside of Docker）：容器内操作的是宿主机守护进程。真正的 DinD 使用 `docker:dind` 镜像。

```bash
docker run -itd --privileged=true -v /var/run/docker.sock:/var/run/docker.sock -v $(which docker):/bin/docker --name centos centos
```

### 28、不裁剪输出

```bash
docker ps -a --no-trunc
```

### 29、创建docker网络并使用

> 备注：subnet指定一个网段， -o选项可以解决使用ifconfig命令看不到自己创建的网桥名字的问题

```bash
docker network create docker01 --subnet=10.10.10.0/24 -o com.docker.network.bridge.name=docker01
```

```bash
docker run -itd --net docker01 --ip 10.10.10.51  镜像名
```

### 30、多阶段构建

```dockerfile
FROM gcc AS mybuildstage
COPY hello.c .
RUN gcc -o hello hello.c
FROM ubuntu
COPY --from=mybuildstage hello .
CMD ["./hello"]
```

### 31、修改 cgroupdriver

```text
vim /etc/systemd/system/docker.service.d/docker-options.conf
...
--exec-opt native.cgroupdriver=systemd
...
--exec-opt native.cgroupdriver=cgroupfs
...
```

### 32、build 不交互，ubuntu、debian

```bash
export DEBIAN_FRONTEND=noninteractive
```

### 33、以非root用户运行docker

```bash
sudo groupadd docker
sudo usermod -aG docker $USER
```

### 34、qt in docker

```bash
xhost + > /dev/null 2>&1
```

```bash
#!/bin/bash

xhost + > /dev/null 2>&1

create_data_volume(){
  for i in $@; do
    name=$(echo $i|cut -d: -f1)
    version=$(echo $i|cut -d: -f2)
    if [ -z "$(docker ps -a -f NAME=$name |grep -v CONTAINER)" ]; then
      echo "Creating $name..."
      docker create --name $name $name:$version
    else
      echo "$name is existed, skipped."
    fi
  done
}

create_data_volume poky:1.0.0

if [ ! -z "$(docker ps -a -f NAME=qt5.6.3 |grep -v CONTAINER)" ]; then
  echo "Starting qt5.6.3..."
  docker restart -t 1 qt5.6.3
else
  echo "Runing qt5.6.3..."
  docker run -itd --net=host \
    -v $HOME/.Xauthority:$HOME/.Xauthority \
    -v /tmp/.X11-unix:/tmp/.X11-unix \
    -e DISPLAY=$DISPLAY \
    --volumes-from poky:ro \
    -v /opt/qtworkspace:/opt/workspace \
    --name qt5.6.3 qt5.6.3:1.0.0
fi
```

### 35、最小化安装应用

```bash
apt install --no-install-recommends --no-install-suggests
rm -rf /var/lib/apt/lists/*
```

```bash
apk add --no-cache
rm -rf /var/cache/apk/*
```

```bash
pip install --no-cache-dir
docker build --no-cache
```

### 36、使用cache构建镜像

```bash
docker build --cache-from mongo:3.2 -t mongo:3.2.1 .
```

### 37、docker远程访问

> 警告：未启用 TLS 的 TCP 端口相当于把 root 权限开放给能访问该端口的任何人，仅限受信网络测试；生产使用 TLS（2376 惯例为 TLS 端口）。

```bash
vim /lib/systemd/system/docker.service
```

```ini
ExecStart=/usr/bin/dockerd -H tcp://0.0.0.0:2376 -H fd:// --containerd=/run/containerd/containerd.sock
```

```bash
systemctl daemon-reload
service docker restart
```

```bash
curl http://localhost:2376/version
```

```text
tcp://<docker-host>:2376
```

### 38、访问 Kubernetes API

参见 [kubectl 本地代理](k8s_use.md)。

### 39、docker 目录迁移

#### 方法一

```bash
systemctl stop docker
mv /var/lib/docker /data/
#cp -arv /var/lib/docker /data/
ln -s /data/docker /var/lib/docker
systemctl start docker
```

#### 方法二

> `--graph`/`-g` 与 daemon.json 的 `graph` 键已废弃（且 `graph` 应为字符串而非数组），新版本使用 `--data-root` / `data-root`。

```bash
vim /lib/systemd/system/docker.service
```

```ini
ExecStart=/usr/bin/dockerd --data-root=/data/docker/
```

```bash
vim /etc/docker/daemon.json
```

```json
{
    "data-root": "/data/docker/"
}
```

### 40、磁盘空间不足

报错 `No space left on device` 时，先在运行 Docker 守护进程的 Linux 主机检查真实数据目录。使用远程 Docker 上下文时，客户端本机的磁盘数据无法反映远端容量。

```bash
docker info --format '数据目录 {{.DockerRootDir}}，存储驱动 {{.Driver}}'
docker system df -v
```

将下面的示例目录换成第一条命令返回的路径。若出错路径来自绑定挂载，还要对对应的宿主机目录做相同检查。

```bash
root=/var/lib/docker
df -h "$root"
df -i "$root"
```

| 观察结果 | 下一步 |
| --- | --- |
| `Use%` 接近 100% | 检查容器日志、可写层、卷和构建缓存。用 `docker ps -a --size` 找出可写层异常增长的容器 |
| `IUse%` 接近 100% | 排查大量小文件或临时文件。仅释放一个大文件可能无法恢复足够的 inode |
| 两者都正常 | 核对错误路径的实际挂载点、用户配额和存储驱动限制。旧版 devicemapper 的限制只适用于对应环境 |

避免直接删除 Docker 数据目录或手工截断运行时管理的文件。针对已确认的来源设置日志轮转、调整存储容量或清理可再生的测试产物。处理后复查两个使用率，再重试原来失败的写入。参见 [Docker 磁盘用量说明](https://docs.docker.com/reference/cli/docker/system/df/)。

### 41、容器反复退出与存储错误

先用 `docker ps -a` 确认容器名和退出时间。将 `example-app` 替换为实际名称。

```bash
name=example-app
docker inspect --format '退出码 {{.State.ExitCode}}，内存终止 {{.State.OOMKilled}}，错误 {{.State.Error}}' "$name"
docker logs --tail 100 --timestamps "$name"
```

- 正常退出但被反复拉起时，检查入口命令和重启策略，确认该程序是否只需运行一次。
- 内存终止标记为真时，对照宿主机内存压力和容器上限。只看退出码 137 无法确定原因。
- 旧环境出现 `devicemapper: Error running deviceCreate` 时，先保存守护进程日志并核对存储后端健康状况。不要直接删除容器元数据或强行清除检查标记。

复查容器运行时长和应用响应。Kubernetes 管理的容器参见 [CrashLoopBackOff](k8s_troubleshooting.md#crashloopbackoff)。

### 42、docker 容器优雅的重启

> 不停止服务器上面的容器，重启dockerd服务。

> 从docker-ce1.12开始，可以配置live-restore参数，以便在守护进程变得不可用时容器保持运行。

```bash
vim /etc/docker/daemon.json
```

```json
{
  "live-restore": true
}
```

```bash
# 在守护进程停机期间保持容器存活
dockerd --live-restore

# 只能使用reload重载
# 相当于发送SIGHUP信号量给dockerd守护进程
systemctl reload docker

# 但是对应网络的设置需要restart才能生效
systemctl restart docker
```

### 43、docker 容器无法删除

> Error response from daemon: Conflict, cannot remove the default name of the container

> 谨慎：手工删除数据目录仅限元数据损坏且已备份的场景，优先尝试 `docker rm -f`；误删会丢失其他容器共享的数据。

```bash
# 删除容器文件
rm -rf /var/lib/docker/containers/f8e8c3...65720

# 重启服务
systemctl restart docker.service
```

### 44、docker 容器中文异常

```bash
# 临时解决
docker exec -it some-mysql env LANG=C.UTF-8 /bin/bash

# 永久解决
docker run --name some-mysql \
    -e MYSQL_ROOT_PASSWORD=my-secret-pw \
    -d mysql:tag --character-set-server=utf8mb4 \
    --collation-server=utf8mb4_unicode_ci
```

### 45、docker容器总线错误

> Bus error (core dumped)

> 原因是在 `docker` 运行的时候，`shm` 分区设置太小导致 `share memory` 不够。不设置 `--shm-size` 参数时，`docker` 给容器默认分配的 `shm` 大小为 `64M`，导致程序启动时不足。具体原因还是因为安装 `pytorch` 包导致了，多进程跑任务的时候，`docker` 容器分配的共享内存太小，导致 `torch` 要在 `tmpfs` 上面放模型数据用于子线程的 共享不足，就出现报错了。

```text
# 问题原因
df -TH
Filesystem     Type     Size  Used Avail Use% Mounted on
overlay        overlay  2.0T  221G  1.4T   3% /
tmpfs          tmpfs     68M     0   68M   0% /dev
shm            tmpfs     68M   41k   68M   1% /dev/shm
```

```bash
# 启动docker的时候加上--shm-size参数(单位为b,k,m或g)
docker run -it --rm --shm-size=200m pytorch/pytorch:latest
```

```yaml
# 在docker-compose添加对应配置
shm_size: '2gb'
```

### 46、docker配置默认网段

```bash
cat /etc/docker/daemon.json
```

```json
{
    "registry-mirrors": ["https://XXXX"],
    "default-address-pools":[{"base":"172.17.0.0/12", "size":24}],
    "experimental": true,
    "default-runtime": "nvidia",
    "live-restore": true,
    "runtimes": {
        "nvidia": {
            "path": "/usr/bin/nvidia-container-runtime",
            "runtimeArgs": []
        }
    }
}
```

`base` 的 /12 边界应写 `172.16.0.0/12`；原记录 `172.17.0.0/12` 不是 /12 边界，解析时会被掩码归整到 172.16.0.0/12，新配置请直接写边界地址。

```bash
docker network inspect app | grep Subnet
```

### 47、docker定时任务

> crontab 条目不支持反斜杠换行，命令需写在同一行。

```text
# Crontab定时任务
0 */6 * * * docker exec -t <container_name> sh -c 'exec mysqldump --all-databases -uroot -p<密码>' > /backup/all-databases.sql
```

### 48、docker删除镜像报错

```bash
# 查询依赖 - image_id表示镜像名称
docker image inspect --format='{{.RepoTags}} {{.Id}} {{.Parent}}' $(docker image ls -q --filter since=<image_id>)

# 根据TAG删除镜像
docker rmi -f c565xxxxc87f

# 删除悬空镜像
docker rmi $(docker images --filter "dangling=true" -q --no-trunc)
```

### 49、scratch镜像

[https://docs.docker.com/develop/develop-images/baseimages/#create-a-simple-parent-image-using-scratch](https://docs.docker.com/develop/develop-images/baseimages/#create-a-simple-parent-image-using-scratch)

完整 rootfs 构建另见 [debootstrap 构建基础镜像](debootstrap.md)。

```dockerfile
FROM scratch
ADD hello /
CMD ["/hello"]
```

```bash
apt-get install build-essential
gcc -o hello -static hello.c

musl-gcc -o hello -static hello.c
```

### 50、通过镜像提取dockerfile

```bash
alias dfimage="docker run -v /var/run/docker.sock:/var/run/docker.sock --rm alpine/dfimage"
dfimage -sV=1.36 mariadb:10.4
```

### 51、distroless镜像

[distroless](https://github.com/GoogleContainerTools/distroless)

[rules_docker](https://github.com/bazelbuild/rules_docker)

> static      2.34MB
> 
> base       20.3MB
> 
> cc            22.6MB

> latest
> 
> nonroot
> 
> debug
> 
> debug-nonroot

> 第三方代理地址（gcr.dockerproxy.com）可用性随时间变化，拉取失败时换回官方源。

```bash
docker pull gcr.io/distroless/base
docker pull gcr.dockerproxy.com/distroless/static:nonroot
docker pull gcr.dockerproxy.com/distroless/base
docker pull gcr.dockerproxy.com/distroless/base-debian10
docker pull gcr.dockerproxy.com/distroless/base-debian11
docker pull gcr.dockerproxy.com/distroless/base-debian9
docker pull gcr.dockerproxy.com/distroless/cc
docker pull gcr.dockerproxy.com/distroless/cc-debian10
docker pull gcr.dockerproxy.com/distroless/cc-debian11
docker pull gcr.dockerproxy.com/distroless/cc-debian9
docker pull gcr.dockerproxy.com/distroless/dotnet
docker pull gcr.dockerproxy.com/distroless/dotnet-debian10
docker pull gcr.dockerproxy.com/distroless/dotnet-debian9
docker pull gcr.dockerproxy.com/distroless/java
docker pull gcr.dockerproxy.com/distroless/java-debian10
docker pull gcr.dockerproxy.com/distroless/java-debian11
docker pull gcr.dockerproxy.com/distroless/java-debian9
docker pull gcr.dockerproxy.com/distroless/nodejs
docker pull gcr.dockerproxy.com/distroless/nodejs-debian10
docker pull gcr.dockerproxy.com/distroless/nodejs-debian11
docker pull gcr.dockerproxy.com/distroless/nodejs-debian9
docker pull gcr.dockerproxy.com/distroless/python2.7
docker pull gcr.dockerproxy.com/distroless/python2.7-debian10
docker pull gcr.dockerproxy.com/distroless/python2.7-debian9
docker pull gcr.dockerproxy.com/distroless/python3
docker pull gcr.dockerproxy.com/distroless/python3-debian10
docker pull gcr.dockerproxy.com/distroless/python3-debian11
docker pull gcr.dockerproxy.com/distroless/python3-debian9
docker pull gcr.dockerproxy.com/distroless/static
docker pull gcr.dockerproxy.com/distroless/static-debian10
docker pull gcr.dockerproxy.com/distroless/static-debian11
docker pull gcr.dockerproxy.com/distroless/static-debian9
```

### 52、清除未使用容器

```bash
docker system prune
```

### 53、docker/moby 官方工具

[https://github.com/moby/moby/tree/master/contrib](https://github.com/moby/moby/tree/master/contrib)

- check-config.sh 检查内核是否支持容器相关功能

- download-frozen-image-v2.sh 通过sh拉取镜像

### 54、拉取arm镜像

```bash
docker pull arm64v8/alpine:3.18
```

### 55、daemon.json 常用配置

默认使用受信任的 HTTPS 仓库。测试环境确实需要 HTTP 仓库时，限制到单个内部地址，避免在公网使用。镜像缓存另见[代理与镜像说明](../proxy.md)。

```json
{
  "insecure-registries": ["registry.example.test:5000"]
}
```

### 56、Dozzle 日志查看器

[https://github.com/amir20/dozzle](https://github.com/amir20/dozzle)

```bash
docker run --name dozzle -d --volume=/var/run/docker.sock:/var/run/docker.sock:ro -p 8888:8080 amir20/dozzle:latest
```

### 57、区分镜像清理范围

先用 `docker image ls --filter dangling=true` 列出悬空镜像。`docker image prune` 默认针对悬空镜像，加 `-a` 会扩大到所有未被容器引用的镜像，包括可能需要的回退版本。`docker system prune` 还涉及停止的容器、未使用的网络与构建缓存。使用 nerdctl 时另行核对 containerd 的命名空间。

### 58、容器调试

本地容器先查 `docker ps -a`、`docker logs --tail 50 容器名` 和 `docker inspect 容器名`。若工作负载由 Kubernetes 管理，先看 [Pod 状态与日志](k8s_use.md)。

### 59、Pod 的访问身份

使用 [ServiceAccount 与授权示例](k8s_yaml.md#serviceaccount) 区分应用身份和管理员身份。CA 证书只能用于验证服务端，不能作为完整的 kubeconfig。

### 60、docker build proxy

```bash
docker build --build-arg HTTP_PROXY=http://<proxy-host>:1080 --build-arg HTTPS_PROXY=http://<proxy-host>:1080 .
```

### 61、docker build --build-arg

```dockerfile
ARG REGISTRY=image.aa.cn:5000/
ARG NAME_TAG=uv:python3.12-bookworm-slim
ARG IMAGE=${REGISTRY}/${NAME_TAG}
FROM ${IMAGE} AS builder
```

```bash
docker build -t a:latest -f Dockerfile --build-arg REGISTRY=image.bb.cn:5000 .
```

### 62、构建并导出

```dockerfile
FROM golang:1.26-bookworm AS builder

WORKDIR /src

ARG GOPROXY=https://goproxy.cn,direct
ARG GOSUMDB=sum.golang.org
ARG HTTP_PROXY=http://<proxy-host>:1080
ARG HTTPS_PROXY=http://<proxy-host>:1080
ARG NO_PROXY
ENV GOPROXY=${GOPROXY}
ENV GOSUMDB=${GOSUMDB}

COPY go.mod go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod \
    go mod download

COPY . .

ARG TARGETOS=linux
ARG TARGETARCH=amd64

RUN --mount=type=cache,target=/go/pkg/mod \
    --mount=type=cache,target=/root/.cache/go-build \
    CGO_ENABLED=0 GOOS=${TARGETOS} GOARCH=${TARGETARCH} \
    go build -trimpath -ldflags="-s -w" \
    -o /out/openclaw-agent-${TARGETOS}-${TARGETARCH} ./cmd/server

FROM scratch AS artifact

COPY --from=builder /out/ /
```

```bash
# docker buildx build --platform linux/amd64 -f Dockerfile --output type=local,dest=./dist .
docker build -f Dockerfile --target artifact -o . .
```

## 二、Linux 容器资源隔离

Linux 提供的主要的 NameSpace

- Mount NameSpace- 用于隔离文件系统的挂载点
- UTS NameSpace- 用于隔离 HostName 和 DomainName
- IPC NameSpace- 用于隔离进程间通信
- PID NameSpace- 用于隔离进程 ID
- Network NameSpace- 用于隔离网络
- User NameSpace- 用于隔离用户和用户组 UID/GID

## 三、Docker 容器与镜像

![理解Docker容器和镜像](../../imgs/docker_layer.jpg)

### Image Definition

> 镜像（Image）就是一堆只读层（read-only layer）的统一视角，也许这个定义有些难以理解，下面的这张图能够帮助理解镜像的定义。

![深入理解Docker容器和镜像](../../imgs/image_definition.jpg)

> 从左边看到了多个只读层，它们重叠在一起。除了最下面一层，其它层都会有一个指针指向下一层。这些层是Docker内部的实现细节，并且能够在主机（运行Docker的机器）的文件系统上访问到。统一文件系统（union file system）技术能够将不同的层整合成一个文件系统，为这些层提供了一个统一的视角，这样就隐藏了多层的存在，在用户的角度看来，只存在一个文件系统。就可以在图片的右边看到这个视角的形式。可以在主机文件系统上找到有关这些层的文件。需要注意的是，在一个运行中的容器内部，这些层是不可见的。在我的主机上，我发现它们存在于/var/lib/docker/aufs目录下。

> 下文为早期 aufs/graph 存储驱动的目录结构；现代 overlay2 的目录与分层见 [overlay2 镜像分层与存储](overlay2.md)。

```text
sudo tree -L 1 /var/lib/docker/
/var/lib/docker/
├── aufs
├── containers
├── graph
├── init
├── linkgraph.db
├── repositories-aufs
├── tmp
├── trust
└── volumes
7 directories, 2 files
```

### Container Definition

> 容器（container）的定义和镜像（image）几乎一模一样，也是一堆层的统一视角，唯一区别在于容器的最上面那一层是可读可写的。

![深入理解Docker容器和镜像](../../imgs/container_definition.jpg)

> 可能会发现，容器的定义并没有提及容器是否在运行，没错，这是故意的。要点：容器 = 镜像 + 读写层。并且容器的定义并没有提及是否要运行容器。

### Running Container Definition

> 一个运行态容器（running container）被定义为一个可读写的统一文件系统加上隔离的进程空间和包含其中的进程。下面这张图片展示了一个运行中的容器。

![深入理解Docker容器和镜像](../../imgs/runing_container.jpg)

> 正是文件系统隔离技术使得Docker成为了一个前途无量的技术。一个容器中的进程可能会对文件进行修改、删除、创建，这些改变都将作用于可读写层（read-write layer）。下面这张图展示了这个行为。

![深入理解Docker容器和镜像](../../imgs/change_container_layer.jpg)

> 可以通过运行以下命令来验证上面所说的：

```bash
docker run ubuntu touch happiness.txt
```

> 即便是这个ubuntu容器不再运行，依旧能够在主机的文件系统上找到这个新文件。

```bash
find / -name happiness.txt
```

```text
/var/lib/docker/aufs/diff/860a7b...889/happiness.txt
```

### Image Layer Definition

> 为了将零星的数据整合起来，提出了镜像层（image layer）这个概念。下面的这张图描述了一个镜像层，通过图片能够发现一个层并不仅仅包含文件系统的改变，它还能包含了其他重要信息。

![深入理解Docker容器和镜像](../../imgs/image_layer_definition.jpg)

> 元数据（metadata）就是关于这个层的额外信息，它不仅能够让Docker获取运行和构建时的信息，还包括父层的层次信息。需要注意，只读层和读写层都包含元数据。

![深入理解Docker容器和镜像](../../imgs/rw_md.jpg)

> 除此之外，每一层都包括了一个指向父层的指针。如果一个层没有这个指针，说明它处于最底层。

![深入理解Docker容器和镜像](../../imgs/layer_point.jpg)

### Metadata Location

> 我发现在我自己的主机上，镜像层（image layer）的元数据被保存在名为”json”的文件中，比如说：

```text
/var/lib/docker/graph/e809f156dc985.../json
```

> e809f156dc985...就是这层的id

> 一个容器的元数据好像是被分成了很多文件，但或多或少能够在/var/lib/docker/containers/<id>目录下找到，<id>就是一个可读层的id。这个目录下的文件大多是运行时的数据，比如说网络，日志等等。

### 全局理解（Tying It All Together)

> 现在，让结合上面提到的实现细节来理解Docker的命令。

```bash
docker create <image-id>
```

![深入理解Docker容器和镜像](../../imgs/create_image.jpg)

> docker create 命令为指定的镜像（image）添加了一个可读写层，构成了一个新的容器。注意，这个容器并没有运行。

![深入理解Docker容器和镜像](../../imgs/new_rw_layer.jpg)

```bash
docker start <container-id>
```

![深入理解Docker容器和镜像](../../imgs/docker_start.jpg)

> Docker start命令为容器文件系统创建了一个进程隔离空间。注意，每一个容器只能够有一个进程隔离空间。

```bash
docker run <image-id>
```

![深入理解Docker容器和镜像](../../imgs/docker_run.jpg)

> 看到这个命令，通常会有一个疑问：docker start 和 docker run命令有什么区别。

![深入理解Docker容器和镜像](../../imgs/diff_run_and_create.jpg)

> 从图片可以看出，docker run 命令先是利用镜像创建了一个容器，然后运行这个容器。这个命令非常的方便，并且隐藏了两个命令的细节，但从另一方面来看，这容易让用户产生误解。

```bash
docker ps
```

![深入理解Docker容器和镜像](../../imgs/docker_ps.jpg)

> docker ps 命令会列出所有运行中的容器。这隐藏了非运行态容器的存在，如果想要找出这些容器，我们需要使用下面这个命令。

```bash
docker ps -a
```

![深入理解Docker容器和镜像](../../imgs/docker_ps_a.jpg)

> docker ps -a命令会列出所有的容器，不管是运行的，还是停止的。

```bash
docker images
```

![深入理解Docker容器和镜像](../../imgs/docker_image.jpg)

> docker images命令会列出了所有顶层（top-level）镜像。实际上，在这里我们没有办法区分一个镜像和一个只读层，所以我们提出了top-level镜像。只有创建容器时使用的镜像或者是直接pull下来的镜像能被称为顶层（top-level）镜像，并且每一个顶层镜像下面都隐藏了多个镜像层。

```bash
docker images -a
```

![深入理解Docker容器和镜像](../../imgs/docker_image_a.jpg)

> docker images -a命令列出了所有的镜像，也可以说是列出了所有的可读层。如果想要查看某一个image-id下的所有层，可以使用docker history来查看。

```bash
docker stop <container-id>
```

![深入理解Docker容器和镜像](../../imgs/docker_stop.jpg)

> docker stop命令会向运行中的容器发送一个SIGTERM的信号，然后停止所有的进程。

```bash
docker kill <container-id>
```

![深入理解Docker容器和镜像](../../imgs/docker_kill.jpg)

> docker kill 命令向所有运行在容器中的进程发送了一个不友好的SIGKILL信号。

```bash
docker pause <container-id>
```

![深入理解Docker容器和镜像](../../imgs/docker_pause.jpg)

> `docker stop` 和 `docker kill` 会发送信号。Linux 上的 `docker pause` 使用 cgroups 暂停容器内的进程，恢复时使用 `docker unpause`。参见 [Docker pause 文档](https://docs.docker.com/reference/cli/docker/container/pause/)。

```bash
docker rm <container-id>
```

![深入理解Docker容器和镜像](../../imgs/docker_rm.jpg)

> docker rm命令会移除构成容器的可读写层。注意，这个命令只能对非运行态容器执行。

```bash
docker rmi <image-id>
```

![深入理解Docker容器和镜像](../../imgs/docker_rmi.jpg)

> docker rmi 命令会移除构成镜像的一个只读层。只能够使用docker rmi来移除最顶层（top level layer）（也可以说是镜像），也可以使用-f参数来强制删除中间的只读层。

```bash
docker commit <container-id>
```

![commit](../../imgs/docker_commit1.jpg)

![深入理解Docker容器和镜像](../../imgs/docker_commit.jpg)

> docker commit命令将容器的可读写层转换为一个只读层，这样就把一个容器转换成了不可变的镜像。

```bash
docker build
```

![深入理解Docker容器和镜像](../../imgs/docker_build.jpg)

> docker build命令非常有趣，它会反复的执行多个命令。

![深入理解Docker容器和镜像](../../imgs/docker_build1.jpg)

> 从上图可以看到，build命令根据Dockerfile文件中的FROM指令获取到镜像，然后重复地1）run（create和start）、2）修改、3）commit。在循环中的每一步都会生成一个新的层，因此许多新的层会被创建。

```bash
docker exec <running-container-id>
```

![深入理解Docker容器和镜像](../../imgs/docker_exec.jpg)

> docker exec 命令会在运行中的容器执行一个新进程。

```bash
docker inspect <container-id> or <image-id>
```

![深入理解Docker容器和镜像](../../imgs/docker_inspect.jpg)

> docker inspect命令会提取出容器或者镜像最顶层的元数据。

```bash
docker save <image-id>
```

![深入理解Docker容器和镜像](../../imgs/docker_save.jpg)

> docker save命令会创建一个镜像的压缩文件，这个文件能够在另外一个主机的Docker上使用。和export命令不同，这个命令为每一个层都保存了它们的元数据。这个命令只能对镜像生效。

```bash
docker export <container-id>
```

![深入理解Docker容器和镜像](../../imgs/docker_export.jpg)

> docker export命令创建一个tar文件，并且移除了元数据和不必要的层，将多个层整合成了一个层，只保存了当前统一视角看到的内容（译者注：export后的容器再import到Docker中，通过docker images --tree命令只能看到一个镜像；而save后的镜像则不同，它能够看到这个镜像的历史镜像。--tree 为旧版命令，现已移除）。

```bash
docker history <image-id>
```

![深入理解Docker容器和镜像](../../imgs/docker_history.jpg)

> docker history命令递归地输出指定镜像的历史镜像。

## 四、Dockerfile 编写实践

### 1、创建短暂的容器

> 你定义的图像Dockerfile应该生成尽可能短暂的容器。通过“短暂”，我们的意思是容器可以被停止和销毁，然后重建并用绝对最小的设置和配置替换。

### 2、了解构建上下文

> 发出docker build命令时，当前工作目录称为*构建上下文*。默认情况下，假定Dockerfile位于此处，但您可以使用文件flag（-f）指定其他位置。无论Dockerfile实际存在的位置如何，当前目录中的所有文件和目录的递归内容都将作为构建上下文发送到Docker守护程序。

### 3、通过stdin管道Dockerfile

> Docker能够通过stdin与本地或远程构建上下文管道Dockerfile来构建映像。 通过stdin管道Dockerfile对于执行一次性构建非常有用，无需将Dockerfile写入磁盘，或者在生成Dockerfile的情况下，并且之后不应该持久化。

### 4、排除.dockerignore

> 要排除与构建无关的文件（不重构源存储库），请使用.dockerignore文件。此文件支持与.gitignore文件类似的排除模式。

### 5、使用多阶段构建

> 多阶段构建允许您大幅减小最终image的大小，而无需减少中间层和文件的数量。

> 由于image是在构建过程的最后阶段构建的，因此可以通过利用构建缓存来最小化image层。

### 6、避免安装不必要的包

> 为了降低复杂性，依赖性，文件大小和构建时间，请避免安装额外的或不必要的软件包，只是因为它们可能“很好”。

### 7、解耦应用程序

> 每个容器应该只关注一个问题。将应用程序分离到多个容器中可以更容易地水平扩展和重用容器。

### 8、最小化层数

> 只有说明RUN，COPY，ADD创建图层。其他指令创建临时中间图像，并不增加构建的大小。

> 在可能的情况下，使用多阶段构建，并仅将所需的工件复制到最终图像中。这允许您在中间构建阶段中包含工具和调试信息，而不会增加最终图像的大小。

### 9、对多行参数进行排序

> 只要有可能，通过按字母顺序排序多行参数来缓解以后的更改。这有助于避免重复包并使列表更容易更新。这也使PR更容易阅读和审查。

### 10、利用构建缓存

> 构建映像时，Docker会逐步Dockerfile执行您的指令， 按指定的顺序执行每个指令。在检查每条指令时，Docker会在其缓存中查找可以重用的现有image，而不是创建新的（重复）image。

## 五、在 Docker 中运行 Windows

[dockur/windows](https://github.com/dockur/windows)

[dockerhub_dockurr/windows](https://hub.docker.com/r/dockurr/windows)

### 1、提前准备 Windows ISO

> 自定义 ISO 需绑定到容器内的 `/custom.iso`，此时 `VERSION` 环境变量被忽略；也可用 `VERSION` 指定 ISO 的下载 URL。

```bash
mkdir /storage
cp *.iso /storage/custom.iso
```

### 2、启动容器

```bash
docker run -itd \
    -p 8006:8006 \
    -p 3389:3389 \
    --device=/dev/kvm \
    --cap-add NET_ADMIN \
    --stop-timeout 120 \
    -e RAM_SIZE="10G" \
    -e CPU_CORES="10" \
    -e DISK_SIZE="100G" \
    -v /storage/custom.iso:/custom.iso \
    --name win11 \
    dockurr/windows
```

### 3、通过浏览器安装

```text
http://{IP}:8006
```

## 六、在 Docker 中运行 macOS

> macOS Containers 是一个可以在 macOS 中运行 macOS 的 Docker 容器

[https://meta.appinn.net/t/topic/47790](https://meta.appinn.net/t/topic/47790)

[https://github.com/macOScontainers/homebrew-formula](https://github.com/macOScontainers/homebrew-formula)

```bash
# Install packages
brew install --cask macfuse
brew install docker docker-buildx macOScontainers/formula/bindfs macOScontainers/formula/containerd macOScontainers/formula/dockerd macOScontainers/formula/rund 

# Start services 
sudo brew services start containerd 
sudo brew services start dockerd 

# Set up BuildKit 
mkdir -p ~/.docker/cli-plugins 
ln -sfn /opt/homebrew/opt/docker-buildx/bin/docker-buildx ~/.docker/cli-plugins/docker-buildx
```

```bash
echo <YOUR_ACCESS_TOKEN> | docker login ghcr.io -u <GITHUB_USERNAME> --password-stdin
```

```bash
docker run --rm -it ghcr.io/macoscontainers/macos-jail/ventura:latest echo "Hello from macOS container ^_^"
```
