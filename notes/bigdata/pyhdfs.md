# 用 PyHDFS 访问 HDFS

在项目环境安装 `python -m pip install PyHDFS`。客户端通过 WebHDFS 访问 NameNode，先查集群配置里的 HTTP 地址。下面沿用旧集群的 `hadoop3:50070`，不要填入 `fs.defaultFS` 的 RPC 端口。

## 只读验证

```python
from pyhdfs import HdfsClient

client = HdfsClient(hosts="hadoop3:50070")
print(client.get_home_directory())
for name in client.listdir("/")[:10]:
    print(name)
```

用同一身份的 `hdfs dfs -ls /` 对照目录项。若能列目录却读不到文件，还要检查客户端能否解析并访问 DataNode 地址。

## 常用方法

[PyHDFS 接口说明](https://pyhdfs.readthedocs.io/en/latest/pyhdfs.html) · [HDFS 读写流程](hadoop.md)

* copy_from_local(self, localsrc, dest, **kwargs)

* copy_to_local(self, src, localdest, **kwargs)

* create(self, path, data, **kwargs)

* delete(self, path, **kwargs)

* get_active_namenode(self, max_staleness=None)

* get_content_summary(self, path, **kwargs)

* get_file_status(self, path, **kwargs)

* get_home_directory(self, **kwargs)

* list_status(self, path, **kwargs)

  List the statuses of the files/directories in the given path if the path is a directory.
* listdir(self, path, **kwargs)

* mkdirs(self, path, **kwargs)

* open(self, path, **kwargs)

* rename(self, path, destination, **kwargs)
