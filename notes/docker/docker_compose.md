# Docker Compose 服务编排

在 Compose 文件所在目录运行 `docker compose config --quiet` 检查变量替换与合并结果，再用 `docker compose ps` 对照服务状态。共享配置前隐藏环境变量中的敏感值。

## 一、安装

https://github.com/docker/compose/releases

```bash
mkdir -p ~/.docker/cli-plugins/
curl -SL https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m) \
    -o ~/.docker/cli-plugins/docker-compose
chmod +x ~/.docker/cli-plugins/docker-compose
```

```bash
docker compose version
```

## 二、Compose 命令对照

新项目按 [Compose 插件安装说明](https://docs.docker.com/compose/install/) 配置，使用 `docker compose --help` 查看可用命令。下面保留独立版 `docker-compose` 的旧帮助输出。

```text
build    Build or rebuild services
bundle   Generate a Docker bundle from the Compose file
config   Validate and view the Compose file
create   Create services
down     Stop and remove containers, networks, images, and volumes
events   Receive real time events from containers
exec     Execute a command in a running container
help     Get help on a command
images   List images
kill     Kill containers
logs     View output from containers
pause    Pause services
port     Print the public port for a port binding
ps       List containers
pull     Pull service images
push     Push service images
restart  Restart services
rm       Remove stopped containers
run      Run a one-off command
scale    Set number of containers for a service
start    Start services
stop     Stop services
top      Display the running processes
unpause  Unpause services
up       Create and start containers
version  Show the Docker-Compose version information
```

## 三、常用命令

在 Compose 文件所在目录运行，示例服务名为 `nginx`。按需单独执行各行。

```bash
docker compose config -q           # 校验配置
docker compose up -d nginx         # 后台启动
docker compose ps                  # 查看状态
docker compose exec nginx sh       # 进入容器
docker compose logs -f nginx       # 持续查看日志
docker compose events --json nginx # 查看事件
docker compose build nginx         # 构建镜像
docker compose build --no-cache nginx
docker compose restart nginx
docker compose pause nginx
docker compose unpause nginx
docker compose stop nginx
docker compose start nginx
docker compose run --no-deps --rm php-fpm php -v
```

`docker compose rm nginx` 删除已停止的服务容器。`docker compose down` 会停止并移除整个项目的服务容器和项目网络。执行前请核对项目和数据卷，默认不会删除镜像。
