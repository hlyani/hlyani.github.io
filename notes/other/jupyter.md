# Jupyter Notebook 本地使用

## 在项目环境中启动

先激活项目的虚拟环境，再进入笔记目录。例如在 Windows PowerShell 中执行 `Set-Location 'K:\AI\content\test'`。工作目录决定文件浏览器的起点。

```bash
python -m pip install jupyter
python -c "import sys; print(sys.executable)"
jupyter kernelspec list
jupyter notebook --ip=127.0.0.1 --no-browser --port=8888
```

用本机浏览器打开终端打印的地址，以实际端口为准。带令牌的链接可直接登录，请勿贴到日志或群聊。结束后回到终端按 Ctrl+C 并确认关闭服务。

## 安装成功却无法导入包

在 Notebook 单元格中检查下面两个值。第一个要与终端中的 Python 路径比较，第二个用于判断相对路径从何处开始。

```python
import sys
from pathlib import Path

print(sys.executable)
print(Path.cwd())
```

如果解释器不同，在项目环境中运行 `python -m ipykernel install --user --name notes-env --display-name "Python (notes-env)"`，然后在笔记本的内核菜单中切换到该环境。

## 配置文件与登录

新版 Jupyter Server 可用 `jupyter server --generate-config` 生成配置，用 `jupyter server password` 交互设置密码。已有配置先用 `jupyter --paths` 定位并备份。旧版 Notebook 的 `jupyter notebook --config jupyter_notebook_config.py` 使用另一套配置项，迁移时要核对版本。

Notebook 可执行本机代码。日常使用普通账号并保持本机监听，远程部署先阅读 [Jupyter Server 访问控制说明](https://jupyter-server.readthedocs.io/en/latest/operators/public-server.html)。
