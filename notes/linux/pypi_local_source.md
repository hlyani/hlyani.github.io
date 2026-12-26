# pip 本地包目录与离线索引

## 只给一台离线机器安装

在与目标机系统、架构和 Python 版本匹配的联网环境中准备 `requirements.txt`，尽量固定版本。只下载 wheel，提前发现缺少二进制包的依赖。

```bash
python -m pip download --only-binary=:all: -r requirements.txt -d wheelhouse
```

把依赖清单和整个 `wheelhouse` 目录一起复制到目标机，在新建的虚拟环境内执行。`--no-index` 禁用索引查找，清单中的直接 URL 或版本库依赖仍需提前转换为本地包。

```bash
python -m pip install --no-index --find-links=wheelhouse -r requirements.txt
python -m pip check
```

若提示找不到匹配版本，先比较 `python -m pip debug --verbose` 中兼容的 wheel 标签，再核对包目录是否包含间接依赖。

## 给多台机器提供 simple 索引

旧环境使用 `pip2pi`。已有该工具时，可按以下方式更新索引。每次新增包后都要重新生成 `simple/`，发布目录要包含链接指向的包文件。

```bash
mkdir -p /work/pypi/Packages
pip2tgz /work/pypi/Packages -r requirements.txt
dir2pi /work/pypi/Packages
```

单独同步一个包时可将 `-r requirements.txt` 换成具体包名和版本。客户端配置见[pip 源](../pip.md)，构建自己的 wheel 见[Python 包发布](build_pypi.md)。
