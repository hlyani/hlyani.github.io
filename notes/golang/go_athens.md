# Go Athens 模块代理

Go 下载依赖失败时，先在实际构建环境查看 `go env GOPROXY GOPRIVATE GONOPROXY`。私有模块路径若未匹配预期规则，可能被发给公共代理。下文的 Athens 配置仅适用于自建代理。

[Athens 项目](https://github.com/gomods/athens)

## 一、安装

```bash
docker run -d --restart=always \
    -p 3000:3000 \
    -v ${PWD}/config.toml:/config/config.toml \
    -v ${PWD}/goproxy:/root/go \
    -e all_proxy=http://<代理服务器IP>:1080  \
    -e https_proxy=http://<代理服务器IP>:1080  \
    -e http_proxy=http://<代理服务器IP>:1080  \
    --name athens \
    gomods/athens:latest
```

### 1、config.toml

```toml
GoBinaryEnvVars = ["GOPROXY=https://goproxy.cn", "GOSUMDB=off"]
GoGetWorkers = 100
StorageType = "disk"
#GlobalEndpoint = "https://goproxy.cn,https://proxy.golang.org,https://goproxy.io,direct"
#GlobalEndpoint = "https://proxy.golang.org,direct"
#GlobalEndpoint = "https://goproxy.io,direct"
#GlobalEndpoint = "https://proxy.golang.org"
GlobalEndpoint = "https://mirrors.aliyun.com/goproxy/"
#SumDBs = ["https://sum.golang.org"]
SumDBs = ["https://sum.golang.google.cn/"]
#DownloadMode = "sync"
DownloadMode = "file:/root/go/download.toml"
[Storage]
    [Storage.Disk]
        RootPath = "/root/go"
```

### 2、/root/go/download.toml

```text
downloadURL = "https://mirrors.aliyun.com/goproxy/"

mode = "sync"

download "golang.zx2c4.com/go118/*" {
    mode = "redirect"
    downloadURL = "https://proxy.golang.org"
}
```

## 二、使用

本篇指向自建 Athens；公共 GOPROXY 代理的配置见 [proxy 相关](../proxy.md)。

### 1、浏览器查看已同步包

```text
http://<Athens服务器IP>:3000/catalog
```

### 2、使用

```bash
# export GOPROXY=http://<Athens服务器IP>:3000
go env -w GOPROXY=http://<Athens服务器IP>:3000
go env -w GOSUMDB=off
```
