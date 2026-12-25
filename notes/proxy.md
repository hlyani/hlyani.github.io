# Linux 与开发工具代理配置

## Linux 终端代理

只为单次命令设置代理时，可以用 `https_proxy=http://127.0.0.1:1080 curl -I https://example.com`。需要当前终端持续使用时，先确认代理监听的协议和端口。

```bash
export http_proxy=http://127.0.0.1:1080
export https_proxy="$http_proxy" ftp_proxy="$http_proxy"
export HTTP_PROXY="$http_proxy" HTTPS_PROXY="$https_proxy" FTP_PROXY="$ftp_proxy"
export no_proxy="localhost,127.0.0.1,::1"
export NO_PROXY="$no_proxy"
```

支持 SOCKS5 的客户端也可单独设置 `export ALL_PROXY=socks5h://127.0.0.1:1080`。已配置的协议专用代理可能优先，测试前可先取消原设置。

```bash
unset all_proxy https_proxy http_proxy ftp_proxy no_proxy
unset ALL_PROXY HTTPS_PROXY HTTP_PROXY FTP_PROXY NO_PROXY
```

## curl 使用代理

```bash
curl -O XX --socks5 192.168.0.127:1080
```

## wget 使用代理

##### 1、修改环境变量

```bash
export http_proxy=http://192.168.0.127:1080
```

##### 2、修改 /etc/wgetrc 或 ~/.wgetrc

```
#You can set the default proxies for Wget to use for http, https, and ftp.
# They will override the value in the environment.
https_proxy = http://192.168.0.127:1080/
http_proxy = http://192.168.0.127:1080/
ftp_proxy = http://192.168.0.127:1080/

# If you do not want to use proxy at all, set this to off.
use_proxy = on
```

##### 3、使用 -e

```bash
wget -e "http_proxy=http://192.168.0.127:1080"
```

##### 4、安装 tsocks

```bash
apt-get -y install tsocks
```

```
vim /etc/tsocks.conf
server = 192.168.0.127
server_type = 5
server_port = 1080
```

```
tsocks wget http://*
```

## docker 使用代理

##### proxy

```
mkdir -p /etc/systemd/system/docker.service.d

echo '[Service]
Environment="HTTP_PROXY=http://192.168.0.127:1080"
Environment="HTTPS_PROXY=http://192.168.0.127:1080"
Environment="NO_PROXY=localhost,127.0.0.1"' | tee > /etc/systemd/system/docker.service.d/http-proxy.conf
```

```bash
systemctl daemon-reload
systemctl restart docker
```

### Docker Hub 镜像缓存

[中科大镜像站](https://mirrors.ustc.edu.cn/help/dockerhub.html) 已关闭 Docker Hub 缓存。请从旧配置中移除对应地址。只使用已确认可信且可用的内部镜像缓存，示例域名需要替换。

把下面的键合并进 `/etc/docker/daemon.json`，保留原有配置。修改前备份，执行 `dockerd --validate --config-file=/etc/docker/daemon.json` 校验。安排维护时间重启服务后，用 `docker info` 检查 Registry Mirrors 和拉取结果。没有镜像缓存时可移除此项。

```json
{
  "registry-mirrors": ["https://mirror.example.com"]
}
```

[Docker 官方镜像缓存说明](https://docs.docker.com/docker-hub/image-library/mirror/)

### 旧版 Azure 镜像辅助脚本

以下工具记录了旧环境的镜像重写方式，使用前请确认服务状态及镜像来源。

[docker_wrapper](https://github.com/silenceshell/docker_wrapper)

> 一个 Python 编写的工具脚本，可以替代系统的 Docker 命令，自动从 Azure 中国拉取镜像并自动 Tag 为目标镜像和删除 Azure 镜像。

```bash
git clone https://github.com/silenceshell/docker-wrapper.git
cp docker-wrapper/docker-wrapper.py /usr/local/bin/
```

```
docker-wrapper pull registry.k8s.io/kube-apiserver:v1.14.1
```

[azk8spull](https://github.com/xuxinkun/littleTools#azk8spull)

> 一个 Shell 编写的脚本，这个脚本功能和 docker-wrapper 类似。同样可以自动从 Azure 中国拉取镜像并自动 Tag 为目标镜像和删除 Azure 镜像。

```bash
git clone https://github.com/xuxinkun/littleTools
cd littleTools
chmod +x install.sh
./install.sh
```

```
azk8spull quay.io/kubernetes-ingress-controller/nginx-ingress-controller:0.24.1
```

## containerd使用代理

```
mkdir -p /etc/systemd/system/containerd.service.d

echo '[Service]
Environment="HTTP_PROXY=http://192.168.0.127:1080"
Environment="HTTPS_PROXY=http://192.168.0.127:1080"
Environment="NO_PROXY=localhost,127.0.0.1"' | tee > /etc/systemd/system/containerd.service.d/http_proxy.conf
```

```bash
systemctl daemon-reload
systemctl restart containerd
```

## git 代理

```bash
git config --global http.proxy socks5://192.168.0.127:1080
git config --global https.proxy socks5://192.168.0.127:1080
```

```bash
git config --global url."https://github.com/".insteadOf https://github.com.cnpmjs.org
git config --global url."https://github.com/".insteadOf https://git.sdut.me/
```

[https://ghproxy.com/](https://ghproxy.com/)

```bash
git clone https://ghproxy.com/https://github.com/stilleshan/ServerStatus
```

```bash
wget https://ghproxy.com/https://github.com/stilleshan/ServerStatus/archive/master.zip
```

```bash
curl -O https://ghproxy.com/https://github.com/stilleshan/ServerStatus/archive/master.zip
```



## apt 代理

```
vim /etc/apt/apt.conf
```

```
Acquire::http::proxy "http://192.168.0.127:1080";
Acquire::https::proxy "http://192.168.0.127:1080";
```

```
echo 'Acquire::http::Proxy "http://192.168.0.127:1080";' > /etc/apt/apt.conf.d/proxy.conf
echo 'Acquire::https::Proxy "http://192.168.0.127:1080";' >> /etc/apt/apt.conf.d/proxy.conf
```

## yum 代理

```
vim /etc/yum.conf
```

```
# proxy=http://192.168.0.127:1080
# proxy_username=username
# proxy_password=password

# proxy=http://username:password@proxy_ip:port/
proxy=http://192.168.0.127:1080/
```

## go 代理

```
# 启用 Go Modules 功能
go env -w GO111MODULE=on

# 配置 GOPROXY 环境变量
# go env -w GOPROXY=https://goproxy.io,direct
go env -w GOPROXY=https://goproxy.cn,direct

export GOPROXY="https://athens.azurefd.net"
export GOPROXY="https://mirrors.tencent.com/go/"
export GOPROXY="https://mirrors.aliyun.com/goproxy/"
```

## nodejs/npm 代理

```bash
npm config set registry https://registry.npmmirror.com
npm config set cache /root/.npm
npm config set proxy http://192.168.0.127:1080
npm config set https-proxy http://192.168.0.127:1080
```

## GitHub

[提高访问 github](https://mp.weixin.qq.com/s?__biz=MzI0ODU0NDI1Mg==&mid=2247517171&idx=3&sn=e06c6ed3c104ea3d001883e8cb1dcd36&chksm=e99ded60deea6476ecb19a43a94b25e4a0d57e7ed9ac653ac8d9c33bae8e6836eba28251a0f1&scene=132#wechat_redirect)

> 以下是 GitHub 完全同步仓库

```
https://github.com.cnpmjs.org
https://hub.fastgit.org
```

## systemd

```
vim /etc/systemd/system.conf
[Manager]
DefaultEnvironment="http_proxy=http://proxy:port" "https_proxy=http://proxy:port"
```

## uv

通过 `HTTP_PROXY` 和 `HTTPS_PROXY` 设置网络代理。只需要调整包索引时，请参阅 [pip 与 uv 镜像源](pip.md)。

```bash
HTTPS_PROXY=http://127.0.0.1:7890 uv pip install requests
```
