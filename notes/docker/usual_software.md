# 常用软件的容器部署

这些软件的启动示例可独立使用。部署前逐个列出镜像版本、宿主端口、持久目录与初始化变量。多个服务需要一起启停时可整理为 [Compose 配置](docker_compose.md)。

## 一、docker 构建

```dockerfile
FROM ubuntu:22.04

ARG http_proxy=http://127.0.0.1:1080 https_proxy=$http_proxy

RUN apt update && \
    apt install -y supervisor net-tools iputils-ping vim iproute2 openssh-server openssh-client && \
    apt clean && \
    sed -i "s/#PermitRootLogin prohibit-password/PermitRootLogin yes/g" /etc/ssh/sshd_config && \
    sed -i "s/#PasswordAuthentication yes/PasswordAuthentication yes/g" /etc/ssh/sshd_config && \
    echo "root:<root密码>" | chpasswd && \
    touch /entrypoint.sh && \
    chmod +x /entrypoint.sh && \
    echo "service ssh start" >> /entrypoint.sh && \
    echo "sleep infinity" >> /entrypoint.sh

CMD ["/usr/bin/sh", "-c", "/entrypoint.sh"]
```

> 构建容器内的 `127.0.0.1` 指向容器自身，代理地址需改为构建环境可达的主机地址。

```dockerfile
RUN apt update && apt install -y perftest iperf3 infiniband-diags net-tools iputils-ping wrk vim iproute2 && apt clean
```

## 二、安装

### 1、rocket

[Rocket.Chat 的 Docker 部署说明](https://docs.rocket.chat/docs/deploy-with-docker-docker-compose)
[https://rocket.chat/install](https://rocket.chat/install)

> 旧版记录：mmapv1 引擎与 `--smallfiles` 仅适用于 MongoDB 4.0 及更早版本（4.2 起移除）。副本集名称统一为 rs01。

```bash
docker run -d --name rocketchat-mongo mongo:4.0.10 --smallfiles --oplogSize 128 --replSet rs01 --storageEngine=mmapv1
```

```bash
docker exec -d rocketchat-mongo bash -c 'echo -e "replication:\n replSetName: \"rs01\"" | tee -a /etc/mongod.conf && mongo --eval "printjson(rs.initiate())"'
```

```bash
docker run -d --name rocketchat --link rocketchat-mongo -e "MONGO_URL=mongodb://rocketchat-mongo:27017/rocketchat" -e MONGO_OPLOG_URL=mongodb://rocketchat-mongo:27017/local?replSet=rs01 -e ROOT_URL=http://<host-ip>:3001 -p 3001:3000 rocketchat/rocket.chat:1.2.1
```

### 2、samba

[https://github.com/dperson/samba](https://github.com/dperson/samba)

> ```text
> -s "<name;/path>[;browse;readonly;guest;users;admins;writelist;comment]"
>     Configure a share
>     required arg: "<name>;</path>"
>     <name> is how it's called for clients
>     <path> path to share
>     NOTE: for the default values, just leave blank
>     [browsable] default:'yes' or 'no'
>     [readonly] default:'yes' or 'no'
>     [guest] allowed default:'yes' or 'no'
>     NOTE: for user lists below, usernames are separated by ','
>     [users] allowed default:'all' or list of allowed users
>     [admins] allowed default:'none' or list of admin users
>     [writelist] list of users that can write to a RO share
>     [comment] description of share
> ```

```bash
docker run -it --name samba -p 139:139 -p 445:445 \
  --restart always \
  -e TZ=EST5EDT \
  -v /fs/samba:/mount \
  -d dperson/samba -p \
  -s "samba;/mount/;yes;no;yes;all;all;all;all"
```

```bash
mkdir /opt/test
chmod 777 -R /opt/test
```

```bash
docker run -it -p 139:139 -p 445:445 --name samba -v /opt/test:/mount -d dperson/samba \
            -u "test;<密码>" \
            -s "test;/mount/;yes;no;yes;all;all;all" \
            -w "WORKGROUP" \
            -g "force user= test" \
            -g "guest account= test"
```

```bash
# 查看正在运行的配置参数
testparm -v
```

### 3、gitlab

[在 Docker 中安装 GitLab](https://docs.gitlab.com/install/docker/installation/)

```bash
docker run --detach \
  --hostname gitlab.example.com \
  --publish 8443:443 --publish 8080:80 --publish 8022:22 \
  --name gitlab \
  --restart always \
  --volume /srv/gitlab/config:/etc/gitlab \
  --volume /srv/gitlab/logs:/var/log/gitlab \
  --volume /srv/gitlab/data:/var/opt/gitlab \
  gitlab/gitlab-ce:latest
```

> 默认帐户的用户名是root，第一次访问时，将被重定向到密码重置屏幕,登录后，您可以更改用户名。

```bash
gitlab-ctl reconfigure
gitlab-ctl restart
gitlab-ctl status
gitlab-ctl stop
gitlab-ctl tail                                  
gitlab-ctl stop unicorn
gitlab-ctl stop sidekiq
```

> 新版 GitLab 已用 puma 取代 unicorn，按实际版本选择服务名。

FAQ

（第一条 orm engine 报错来自 Grafana，顺带记录）

> fail to initialize orm engine: Sqlstore::Migration failed err: unable to open database file

```bash
chmod 777 -R ./grafana/data
```

> 2020-10-15_07:07:14.07056 time="2020-10-15T07:07:14Z" level=fatal msg="find gitaly" error="open /var/opt/gitlab/gitaly/gitaly.pid: permission denied" wrapper=3997

```bash
# uid/gid 以镜像内实际用户为准
chown 998:998 gitaly.pid
```

### 4、wiki

[https://www.dokuwiki.org/dokuwiki](https://www.dokuwiki.org/dokuwiki)
> 以下是旧 Bitnami 镜像的部署记录。原仓库已无法公开访问，使用前请核对镜像来源和版本。

```bash
docker run -d -p 9080:8080 -p 9443:8443 --restart=always --name dokuwiki \
 -e DOKUWIKI_USERNAME=admin \
 -e DOKUWIKI_PASSWORD=<密码> \
 -e ALLOW_EMPTY_PASSWORD=yes \
 -v /fs/wiki/data:/bitnami/dokuwiki \
 bitnami/dokuwiki:latest
```
> 可用参数

```text
DOKUWIKI_USERNAME: Dokuwiki application username. Default: user
DOKUWIKI_FULL_NAME: Dokuwiki application user full name. Default: Full Name
DOKUWIKI_PASSWORD: Dokuwiki application password. Default: bitnami1
DOKUWIKI_EMAIL: Dokuwiki application email. Default: user@example.com
DOKUWIKI_WIKI_NAME: Dokuwiki wiki name. Default: Bitnami DokuWiki
```

### 5、redmine

[Redmine 官方镜像](https://hub.docker.com/_/redmine)

> use SQLite3

```bash
docker run -d --name some-redmine redmine
```

> use PostgreSQL

```bash
docker run -d --name some-postgres --network some-network -e POSTGRES_PASSWORD=secret -e POSTGRES_USER=redmine postgres

docker run -d --name some-redmine --network some-network -e REDMINE_DB_POSTGRES=some-postgres -e REDMINE_DB_USERNAME=redmine -e REDMINE_DB_PASSWORD=secret redmine
```

> use MySQL

```bash
docker run -d --name some-mysql --network some-network -e MYSQL_USER=redmine -e MYSQL_PASSWORD=secret -e MYSQL_DATABASE=redmine -e MYSQL_RANDOM_ROOT_PASSWORD=1 mysql:5.7

docker run -d --name some-redmine --network some-network -e REDMINE_DB_MYSQL=some-mysql -e REDMINE_DB_USERNAME=redmine -e REDMINE_DB_PASSWORD=secret redmine
```

### 6、vsftpd

> 旧镜像示例。原仓库已无法公开访问，部署前需核对镜像和证书配置。

> 生成秘钥

```bash
openssl req -x509 -nodes -days 3650 -newkey rsa:2048 -keyout /opt/pub/vsftpd.pem -out /opt/pub/vsftpd.pem
```

> 运行容器

```bash
docker run -d \
    -p 21:21 -p 4559-4564:4559-4564 \
    -e FTP_USER=root -e FTP_PASSWORD=<密码> \
    -v /home/vsftpd:/home/vsftpd \
    -v /var/log/ftp:/var/log \
    -v /opt/pub/vsftpd.pem:/etc/ssl/certs/vsftpd.crt:ro \
    -v /opt/pub/vsftpd.pem:/etc/ssl/private/vsftpd.key:ro \
    -v /home/vsftpd:/srv \
    --restart=always \
    docker.io/panubo/vsftpd vsftpd /etc/vsftpd_ssl.conf
```

### 7、jenkins

[https://www.jenkins.io/doc/book/installing/docker/](https://www.jenkins.io/doc/book/installing/docker/)

```bash
docker network create jenkins

docker run -d  \
  --restart always \
  --network jenkins \
  --network-alias docker \
  --name jenkins -u root \
  -p 8080:8080  \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v /opt/jenkins:/var/jenkins_home  \
  jenkinsci/blueocean:1.25.2
```

```bash
docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```

**1.webhook**

> 需要安装插件

```text
GitLab
Multibranch Scan Webhook Trigger
Docker
```

> git配置

```text
http://<gitlab-host>:8080/multibranch-webhook-trigger/invoke?token=<trigger-token>
```

>  Url is blocked: Requests to the local network are not allowed

```text
Admin Area > Settings > Network > Outbound requests
Allow requests to the local network from web hooks and services
Allow requests to the local network from system hooks
```

> jenkins配置

```text
Scan by webhook
Trigger token
<trigger-token>
```

**2.新加节点**

> 安装
>
> https://gitee.com/hlyani/apps/blob/master/jenkins_agent/Dockerfile

```bash
mkdir /opt/Jenkins

# Debian/Ubuntu 与 Alpine 按发行版二选一
apt install openjdk-11-jdk

apk add docker openssh openjdk11 git
```

### 8、harbor

[https://github.com/goharbor/harbor](https://github.com/goharbor/harbor)

[Harbor 证书与仓库配置](harbor.md)

部署与重装命令见 [Harbor 镜像与 Helm Chart](harbor.md) 的「部署harbor」「重装」小节，此处不再重复。注意 `docker-compose stop` 没有 `-v` 参数，`down -v` 会删除数据卷。

### 9、nextcloud

```bash
docker run -d \
    --restart always \
    --name nextcloud \
    -p 8000:80 \
    -v /data/nextcloud:/var/www/html \
    nextcloud
```

### 10、svn

```bash
docker run --restart always --name svn -d -v /root/dockers/svn:/var/opt/svn -p 3690:3690 garethflowers/svn-server
```

```bash
docker exec -it svn /bin/sh
```

```bash
svnadmin create svn
```

```bash
vim svnserve.conf
```

```ini
anon-access = none             # 匿名用户不可读写，也可设置为只读 read
auth-access = write            # 授权用户可写
password-db = passwd           # 密码文件路径，相对于当前目录
authz-db = authz               # 访问控制文件
realm = /var/opt/svn/svn       # 认证命名空间，会在认证提示界面显示，并作为凭证缓存的关键字，可以写仓库名称比如svn
```

```bash
vim passwd
```

```ini
[users]
# harry = harryssecret
# sally = sallyssecret
admin = <密码>
```

```bash
vim authz
```

```ini
[groups]
owner = admin
[/]               # / 表示所有仓库
admin = rw        # 用户 admin 在所有仓库拥有读写权限
[svn:/]           # 表示以下用户在仓库 svn 的所有目录有相应权限
@owner = rw       # 表示 owner 组下的用户拥有读写权限
```

```bash
svn co svn://127.0.0.1:3690/svn
```

### 11、mariadb

```bash
docker pull mariadb:10.4
docker run -d --name mariadb -e MYSQL_ROOT_PASSWORD=<root密码> -p 3306:3306 mariadb:10.4
```

### 12、redis

```bash
docker run -d --name redis -p 6379:6379 redis
```

### 13、squid

[https://hub.docker.com/r/ubuntu/squid](https://hub.docker.com/r/ubuntu/squid)

```bash
docker run -d --name squid-container -e TZ=UTC -p 3128:3128 ubuntu/squid:5.2-22.04_beta
```

### 14、clash

```bash
# clash-linux-amd64-latest
# https://github.com/szkzn/Clash_Core_Latest_Bak_2023-09-05
wget -O config.yaml "http://XXX/api/v1/client/subscribe?token=XXX&flag=clash"
wget https://cdn.jsdelivr.net/gh/Dreamacro/maxmind-geoip@release/Country.mmdb
```

```dockerfile
FROM alpine
COPY clash cache.db config.yaml Country.mmdb /opt/
CMD ["/opt/clash", "-d", "/opt"]
```

```bash
docker run -d --net=host --restart=always --name clash clash:1.0.0
```

### 15、easyconnect

```bash
docker run -d \
--device /dev/net/tun \
--cap-add NET_ADMIN \
--name easyconnect \
--restart=always \
-p 127.0.0.1:1080:1080 \
-p 127.0.0.1:8888:8888 \
-e EC_VER=7.6.3 \
-e CLI_OPTS="-d https://<vpn-server> -u <用户名> -p <密码>" \
hagb/docker-easyconnect:cli
```

### 16、redis-stack

```bash
docker run -d --restart always --name redis-stack -p 6379:6379 redis/redis-stack:latest
```

### 17、memos

```bash
docker run -d \
 --name memos \
 -p 5230:5230 \
 -v ~/.memos/:/var/opt/memos \
 -e MEMOS_DATA=/var/opt/memos \
 neosmemo/memos:stable
```

```bash
docker run -d \
 --name memos \
 -p 5230:5230 \
 -v ~/.memos/:/var/opt/memos \
 -e MEMOS_S3_ENDPOINT=http://<s3-host>:9000 \
 -e MEMOS_S3_BUCKET=memos \
 -e MEMOS_S3_ACCESS_KEY=<access-key> \
 -e MEMOS_S3_SECRET_KEY=<secret-key> \
 -e MEMOS_S3_REGION=us-east-1 \
 -e MEMOS_S3_USE_SSL=false \
 neosmemo/memos:stable
```

### 18、minio

```bash
docker run -d \
  --name minio \
  -p 9000:9000 -p 9001:9001 \
  -e MINIO_ROOT_USER=admin \
  -e MINIO_ROOT_PASSWORD=<密码，至少8位> \
  mexiaow/minio:latest server /data --console-address ":9001"
```
