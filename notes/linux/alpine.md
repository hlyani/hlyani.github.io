# Alpine 容器镜像

## 选择基础镜像

| 镜像 | 用途 | 检查命令 |
| --- | --- | --- |
| `alpine` | 验证最小系统环境 | `cat /etc/alpine-release` |
| `python:alpine` | 运行 Python | `python --version` |
| `golang:alpine` | 编译 Go 项目 | `go version` |

原实验使用 `alpine:3.20.2`、`python:alpine3.20` 和 `golang:alpine3.20`。复现前核对标签是否仍可用。构建新镜像时记录具体版本和架构。

## 验证数据库客户端

在一次性容器里先确认当前仓库提供的包和命令，避免把旧版 `mysql-client` 包名直接写死在 Dockerfile 里。

```bash
docker run --rm alpine sh -ec 'cat /etc/alpine-release; apk add --no-cache mariadb-client; mariadb --version'
```

成功时会显示系统版本和客户端版本，无需连接数据库。确认后将相同的镜像版本和安装命令写入构建文件，以 `ENTRYPOINT ["mariadb"]` 启动客户端。

[Alpine 镜像标签](https://hub.docker.com/_/alpine) · [Docker 构建与运行](../docker/docker.md)
