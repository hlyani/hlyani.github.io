# pip 与 uv 镜像源

只为当前项目安装时优先使用临时参数。使用内网仓库时，请先核实域名、证书和依赖来源。需要网络代理时看[代理配置](proxy.md)，要自建索引时看[本地 PyPI 仓库](linux/pypi_local_source.md)。

## 选择镜像

| **镜像**     | **URL**                                               |
| ------------ | ----------------------------------------------------- |
| 清华 TUNA    | `https://pypi.tuna.tsinghua.edu.cn/simple`            |
| 阿里云       | `https://mirrors.aliyun.com/pypi/simple`              |
| 中国科学技术大学 | `https://mirrors.ustc.edu.cn/pypi/simple`         |
| 华为云       | `https://repo.huaweicloud.com/repository/pypi/simple` |
| 腾讯云       | `https://mirrors.cloud.tencent.com/pypi/simple`       |

中科大 PyPI 镜像已迁移到 `mirrors.ustc.edu.cn/pypi/simple`，旧地址 `pypi.mirrors.ustc.edu.cn/simple` 不再作为推荐入口，参见[官方帮助](https://mirrors.ustc.edu.cn/help/pypi.html)。

## pip 临时使用和默认设置

```bash
python -m pip install -i https://pypi.tuna.tsinghua.edu.cn/simple requests
python -m pip install -U pip -i https://mirrors.aliyun.com/pypi/simple
python -m pip config list
```

设置长期默认值前记下原配置。下面三行分别用于设置、查看和取消用户级覆盖。若以前有自定义值，恢复时应重新设置为原值。

```bash
python -m pip config --user set global.index-url https://pypi.tuna.tsinghua.edu.cn/simple
python -m pip config --user get global.index-url
python -m pip config --user unset global.index-url
```

使用配置文件时，将下面的设置合并到当前用户的 pip 配置。具体路径可通过 `python -m pip config debug` 查看。

```ini
[global]
index-url = https://pypi.tuna.tsinghua.edu.cn/simple
```

## 下载到本地与离线安装

缓存目录用于复用下载结果，离线目录用于分发软件包。选择与目标系统相同的操作系统、架构和 Python 版本准备依赖。

```bash
python -m pip cache dir
python -m pip download --only-binary=:all: -d wheelhouse requests
python -m pip install --no-index --find-links=wheelhouse requests
python -m pip check
```

若只有源码包，需要先准备兼容的 wheel。参考 [pip download](https://pip.pypa.io/en/stable/cli/pip_download/)。

## uv

先创建虚拟环境，在项目目录运行下列命令。临时参数只影响当前命令。Flask 部署中的 uv lock/sync 实践见 [Flask 路由、模板与请求处理](python/flask.md)。

```bash
uv venv
uv pip install --default-index https://pypi.tuna.tsinghua.edu.cn/simple requests
uv pip show requests
```

持久设置可选以下一种。使用 `pyproject.toml` 时写入：

```toml
[[tool.uv.index]]
name = "tuna"
url = "https://pypi.tuna.tsinghua.edu.cn/simple"
default = true
```

使用 `uv.toml` 时省略 `tool.uv` 前缀：

```toml
[[index]]
name = "tuna"
url = "https://pypi.tuna.tsinghua.edu.cn/simple"
default = true
```

用 `uv pip list` 查看当前环境。若未使用预期的索引，核对项目配置与 `UV_DEFAULT_INDEX`、`UV_INDEX_URL` 等环境变量，避免公开包含凭据的输出。参见 [uv 索引配置](https://docs.astral.sh/uv/concepts/indexes/)。
