# PyPI 软件包构建与发布

## 一、确认发布目标

先在本地完成构建和安装验证。仅在需要公开发布时才注册 [PyPI](https://pypi.org/account/register/) 账号。内部使用可以直接交付 wheel 或维护[离线索引](pypi_local_source.md)。

## 二、准备源码

一个最小项目包含项目根目录的 `pyproject.toml` 和包目录 `src/notes_demo/__init__.py`。下面的项目名仅供本地演示。将版本号写在一处，避免多个配置文件声明不同版本。

```toml
[build-system]
requires = ["setuptools>=68"]
build-backend = "setuptools.build_meta"

[project]
name = "notes-demo"
version = "0.1.0"
requires-python = ">=3.9"

[tool.setuptools.packages.find]
where = ["src"]
```

新项目可以直接跳到第四节。第三节保留旧项目的 setuptools 写法。

## 三、准备setup文件（全部放在源码根目录）

### 1、准备setup.cfg

`universal = 1` 生成 py2.py3 通用 wheel，仅适用于纯 Python 且同时兼容 Python 2/3 的旧项目；新项目不需要。

```ini
[bdist_wheel]
universal = 1
```

### 2、准备README.rst

具体语法可以参考 http://rest-sphinx-memo.readthedocs.io/en/latest/ReST.html

```rst
========
autopep8
========

.. image:: https://img.shields.io/pypi/v/autopep8.svg
    :target: https://pypi.org/project/autopep8/
    :alt: PyPI Version

.. image:: https://travis-ci.org/hhatto/autopep8.svg?branch=master
    :target: https://travis-ci.org/hhatto/autopep8
    :alt: Build status
.. contents::


Installation
============

From pip::

    $ pip install --upgrade autopep8

Consider using the ``--user`` option_.

.. _option: https://pip.pypa.io/en/latest/user_guide/#user-installs


Requirements
============

autopep8 requires pycodestyle_.

.. _pycodestyle: https://github.com/PyCQA/pycodestyle
```

### 3、准备setup.py

* version：包版本，更新包时更新版本号
* name：包名称
* long_description：必须是rst（reStructuredText）格式，这个内容会显示在pypi包首页，具体语法可以参考http://rest-sphinx-memo.readthedocs.io/en/latest/ReST.html
* install_requires：申明依赖包。安装包时pip会自动安装
* packages = find_packages()，这个参数是导入目录下的所有\__init__.py包

```python
#!/usr/bin/env python
# -*- coding: utf-8 -*-

"""Setup for autopep8."""

import ast
import io

from setuptools import setup


INSTALL_REQUIRES = (
    ['pycodestyle >= 2.5.0']
)


def version():
    """Return version string."""
    with io.open('autopep8.py') as input_file:
        for line in input_file:
            if line.startswith('__version__'):
                return ast.parse(line).body[0].value.s


with io.open('README.rst') as readme:
    setup(
        name='hlautopep8',
        version=version(),
        description='A tool that automatically formats Python code to conform '
                    'to the PEP 8 style guide',
        long_description=readme.read(),
        license='Expat License',
        author='tmp',
        author_email='tmp@gmail.com',
        url='https://tmp/autopep8',
        classifiers=[
            'Development Status :: 5 - Production/Stable',
            'Environment :: Console',
            'Intended Audience :: Developers',
            'License :: OSI Approved :: MIT License',
            'Operating System :: OS Independent',
            'Programming Language :: Python',
            'Programming Language :: Python :: 2',
            'Programming Language :: Python :: 2.7',
            'Programming Language :: Python :: 3',
            'Programming Language :: Python :: 3.4',
            'Programming Language :: Python :: 3.5',
            'Programming Language :: Python :: 3.6',
            'Programming Language :: Python :: 3.7',
            'Topic :: Software Development :: Libraries :: Python Modules',
            'Topic :: Software Development :: Quality Assurance',
        ],
        keywords='automation, pep8, format, pycodestyle',
        install_requires=INSTALL_REQUIRES,
        test_suite='test.test_autopep8',
        py_modules=['autopep8'],
        zip_safe=False,
        entry_points={'console_scripts': ['autopep8 = autopep8:main']},
    )
```

## 四、构建和检查

在项目根目录使用干净的虚拟环境，并确认 `dist/` 没有混入历史版本。

```bash
python -m pip install build twine
python -m build
python -m twine check dist/*
```

正常会生成源码归档 `.tar.gz` 和 wheel `.whl`。检查归档内包含需要的源码、许可证和数据文件，排除本地配置和凭据。

## 五、本地试装

在另一个空环境中，使用 `python -m pip install dist/实际文件名.whl` 安装。从项目目录外执行 `python -c "import notes_demo; print(notes_demo.__file__)"`，确认导入位置属于试装环境。

## 六、发布前复核

先使用 TestPyPI 验证项目页的说明和下载文件。正式发布时只选择已核对的版本和文件，在受控发布环境中使用对应仓库的认证方式。上传后从独立环境按版本号安装并再次测试。

[Python Packaging 官方教程](https://packaging.python.org/en/latest/tutorials/packaging-projects/)

## 七、命令行入口示例

```python
#!/usr/bin/env python
# coding: utf-8

from setuptools import setup

setup(
    name='jujube_pill',
    version='0.0.1',
    author='xlzd',
    author_email='what@the.f*ck',
    url='https://zhuanlan.zhihu.com/p/26159930',
    description=u'吃枣药丸',
    packages=['jujube_pill'],
    install_requires=[],
    entry_points={
        'console_scripts': [
            'jujube=jujube_pill:jujube',
            'pill=jujube_pill:pill'
        ]
    }
)
```

> install\_requires 是这个库所依赖的其它库，当别人使用 pip 等工具安装你的包时，会自动安装你所依赖的包。console_scripts 是这个包所提供的终端命令，比如我希望在安装这个包后可以使用「 jujube 」和「 pill 」两个命令，则按照 setup 文件的写法，当我在终端输入「 jujube 」的时候，将会执行 jujube_pill 包下（__init__ 中）的 jujube 函数。
>
> __init__.py 文件如下：

```python
#!/usr/bin/env python
# encoding=utf-8


def jujube():
    print('吃枣')
 

def pill():
    print('药丸')
```
