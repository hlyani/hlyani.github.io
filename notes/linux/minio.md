# MinIO 对象存储

验证对象存储时，使用专用测试桶上传一个小文件，再下载到另一个路径并用 `cmp` 对比。控制台登录成功只验证管理入口，还需单独检查 S3 API 地址和桶权限。

来源：[minio/minio](https://github.com/minio/minio)

## 一、安装

新版 MinIO 的 S3 API 与 Web 控制台分端口监听，控制台端口需显式指定：

```bash
docker run -d --name minio \
  -p 9090:9000 -p 9091:9001 \
  -e MINIO_ROOT_USER=<access-key> -e MINIO_ROOT_PASSWORD=<secret-key> \
  -v /etc/localtime:/etc/localtime \
  -v /data/minio/data:/data \
  minio/minio server /data --console-address ":9001"
```

```text
S3 API：  http://127.0.0.1:9090/
控制台：  http://127.0.0.1:9091/
未设置环境变量时默认账号：minioadmin / minioadmin（仅限本地试验，生产必须修改）
```

旧版示例把配置挂载到 `/root/.minio`、浏览器直接访问 API 端口，那是 2021 年前旧镜像的行为；新版用环境变量配置账号，控制台独立端口。

## 二、使用

### 1、mc 别名与基本操作

```bash
mc alias set local 'https://<minio-host>:<port>' '<access-key>' '<secret-key>'
mc admin info local
mc ls local/aaa
mc cp local/aaa/file1 .
mc cp ./test local/aaa
mc cp local/aaa/file1 ./
```

旧版 mc 的 `put`/`get` 子命令已并入 `cp`。

### 2、curl 访问

匿名下载（需桶策略允许匿名下载，如 `mc anonymous set download local/aaa`）：

```bash
curl 'https://<minio-host>:<port>/aaa/file1' -o file1
curl -k -C- -O --retry 3 'https://<minio-host>:<port>/aaa/file1'
```

带认证的请求必须使用 AWS Signature V4 签名，MinIO S3 API 不接受 HTTP Basic 认证（`curl -u` 直接访问会失败）。curl 7.75+ 支持 `--aws-sigv4`：

```bash
curl --aws-sigv4 "aws:amz:us-east-1:s3" --user "<access-key>:<secret-key>" \
     -X PUT -T "example.txt" \
     'http://<minio-host>:<port>/mybucket/example.txt'
curl --aws-sigv4 "aws:amz:us-east-1:s3" --user "<access-key>:<secret-key>" \
     -X GET 'http://<minio-host>:<port>/mybucket/example.txt' -o "example.txt"
curl --aws-sigv4 "aws:amz:us-east-1:s3" --user "<access-key>:<secret-key>" \
     -X DELETE 'http://<minio-host>:<port>/mybucket/example.txt'
curl --aws-sigv4 "aws:amz:us-east-1:s3" --user "<access-key>:<secret-key>" \
     -X GET "http://<minio-host>:<port>/mybucket?list-type=2"
```

### 3、mc 命令速查

下表为旧版 mc 命令集，新版以 `mc --help` 为准（如 `policy`→`anonymous`、`config host`→`alias`、`put`/`get`→`cp`，`events`/`session`/`config` 等已移除或调整）。

| 命令    | 作用                                          |
| ------- | --------------------------------------------- |
| ls      | 列出文件和文件夹                              |
| mb      | 创建一个存储桶或一个文件夹                    |
| cat     | 显示文件和对象内容                            |
| pipe    | 将一个STDIN重定向到一个对象或者文件或者STDOUT |
| share   | 生成用于共享的URL                             |
| cp      | 拷贝文件和对象                                |
| mirror  | 给存储桶和文件夹做镜像                        |
| find    | 基于参数查找文件                              |
| diff    | 对两个文件夹或者存储桶比较差异                |
| rm      | 删除文件和对象                                |
| events  | 管理对象通知                                  |
| watch   | 监听文件和对象的事件                          |
| policy  | 管理访问策略                                  |
| session | 为cp命令管理保存的会话                        |
| config  | 管理mc配置文件                                |
| update  | 检查软件更新                                  |
| version | 输出版本信息                                  |

### 4、容器方式运行 MinIO Client

```bash
docker run -it --entrypoint=/bin/sh minio/mc
```

```bash
mc alias set minio 'http://<minio-host>:9090' minioadmin minioadmin --api s3v4
mc ls minio               # 查看存储桶
mc ls minio/test          # 查看存储桶test中存在的文件
mc mb minio/dnps          # 创建一个名为dnps的存储桶

mc share download minio/test/small.jpg   # 共享test桶下small.jpg文件的下载路径

mc find minio/test --name "*.jpg"        # 查找test存储桶中的jpg文件

mc anonymous set download minio/dnps/    # 设置匿名权限：none, download, upload, public（旧版为 mc policy set）
mc anonymous list minio/dnps/            # 查看存储桶当前匿名权限（旧版为 mc policy list）

mc cp minio/test/small.jpg minio/dnps/   # 拷贝文件和对象
```
