# PyQt5 界面开发与打包

Qt Designer 生成的是界面描述文件。将信号绑定与业务逻辑放在独立模块，重新生成界面代码时就不会丢失改动。打包后在没有开发环境的机器上核对图标、字体和平台插件。

## 1、Qt Creator

记录使用的版本为 qt-creator-opensource-windows-x86_64-4.5.0，其中的 designer.exe 可单独用于设计 `.ui` 界面。安装参考旧文 [CSDN：Qt Creator](http://blog.csdn.net/Angelasan/article/details/44917283)。

把 form.ui 文件编译为 form.py 文件：到保存 form.ui 的目录，Shift+右键，在当前路径打开控制台，执行：

```bash
pyuic5 form.ui -o form.py
```

## 2、安装pyqt5

```bash
pip install PyQt5
```

## 3、打包工具

参考旧文 [CSDN：PyInstaller 打包](http://blog.csdn.net/lqzdreamer/article/details/77917493) 与 [legendtkl：PyInstaller](http://legendtkl.com/2015/11/06/pyinstaller/)。

PyInstaller：

```bash
pip install pyinstaller
pyinstaller YOUR_APP.py

# 打包成一个文件并隐藏控制台窗口：--onefile 与 -F、--noconsole 与 -w 等价
pyinstaller --onefile --noconsole script.py
pyinstaller -F -w script.py
```

py2exe（仅 Windows）：

```bash
pip install py2exe
```

cx_Freeze：

```bash
pip install cx_Freeze
```

setup.py 示例：

```python
import sys
from cx_Freeze import setup, Executable

# Dependencies are automatically detected, but it might need fine tuning.
build_exe_options = {"packages": ["os"], "excludes": ["tkinter"]}

# GUI applications require a different base on Windows (the default is for a
# console application).
base = None
if sys.platform == "win32":
    base = "Win32GUI"

setup(name="test",
      version="1.0",
      description="My GUI application!",
      options={"build_exe": build_exe_options},
      executables=[Executable("test.py", base=base)])
```

```bash
python setup.py build
```

## 4、pyqt相关问题

窗口按钮与大小控制：

```python
# 禁止最大化按钮（只保留最小化）
MainWindow.setWindowFlags(QtCore.Qt.WindowMinimizeButtonHint)

# 禁止拉伸窗口大小
MainWindow.setFixedSize(MainWindow.width(), MainWindow.height())

# 恢复默认窗口标志（含最小化与最大化按钮）
self.setWindowFlags(QtCore.Qt.Window)
```

Win10 上 Python3 通过 pip 安装时出现 UnicodeDecodeError（旧版 pip 的问题，新版已修复）：

打开 `c:\program files\python36\lib\site-packages\pip\compat\__init__.py` 约 75 行，把 `return s.decode('utf_8')` 改为 `return s.decode('cp936')`。

原因：编码问题。虽然 py3 统一用 utf-8，但 Windows 中文终端显示用的还是 GBK（cp936）编码。

学习地址：[py40 PyQt5 教程](http://code.py40.com/face)。