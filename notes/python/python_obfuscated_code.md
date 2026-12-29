# Python 代码混淆

混淆、打包和编译会改变程序的分发形式，无法保护硬编码的密钥。需要认证时从受控配置读取凭据，交付前检查产物中是否包含本机配置或调试数据。

## 1、字符串编码（base64）

base64 只是可逆编码，不是加密，拿到字符串即可还原，只能算最弱的混淆。

```python
import base64

# 编码
a = base64.b64encode(b'cat /sys/class/dmi/id/product_uuid')

# 解码
b = bytes.decode(base64.b64decode('Y2F0IC9zeXMvY2xhc3MvZG1pL2lkL3Byb2R1Y3RfdXVpZA=='))
```

## 2、在线方法，变量混淆

<http://pyob.oxyry.com/>（在线变量名混淆服务，可用性随时间变化）

## 3、nuitka

```bash
pip install nuitka
nuitka3 --module register.py
# 通用写法（nuitka3 是部分发行版的命令名）：
python -m nuitka --module register.py
```

## 4、Cython

```bash
pip install Cython
python setup.py build_ext --inplace
```

setup.py 内容：

```python
from setuptools import setup
from Cython.Build import cythonize

setup(
    ext_modules=cythonize("hello.py")
)
```

> 原例使用 `from distutils.core import setup`；distutils 在 Python 3.12 已移除，改用 setuptools。

## 5、变量混淆

```bash
pip install pyminifier
pyminifier -O register.py
```

`-O`（`--obfuscate`）混淆函数、变量和类名。pyminifier 更新缓慢，使用前先确认与当前 Python 版本兼容。

## 6、python编译

```bash
python -m compileall controllers.py
```

compileall 只生成 `.pyc` 字节码，可被反编译还原，不构成保护。