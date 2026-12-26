# Python logging 日志配置

日志没有输出时，先看记录器是否接收这个级别，再看各处理器的过滤条件。日志重复时，检查同一个处理器是否被多次添加，以及消息是否继续传播给根记录器。

## 日志级别与默认输出

常用级别从低到高是 `DEBUG`、`INFO`、`WARNING`、`ERROR`、`CRITICAL`。非根记录器设为 `NOTSET` 时，沿父级查找有效级别。以下示例分别在新的 Python 进程中运行，避免上一段的配置干扰结果。

```python
import logging

logging.debug("调试")
logging.info("启动")
logging.warning("空间不足")
```

在未配置过日志的普通脚本中，只会在标准错误流看到 `WARNING:root:空间不足`。

## 同时写文件和控制台

只写文件时可使用 `logging.basicConfig(filename="myapp.log", level=logging.INFO)`。需要两个输出目标或按大小轮转时，使用处理器。以下示例将调试信息写入文件，控制台仅显示警告及以上级别。

```python
import logging
from logging.handlers import RotatingFileHandler

logger = logging.getLogger("notes")
logger.setLevel(logging.DEBUG)
logger.propagate = False

file_log = RotatingFileHandler(
    "notes.log", maxBytes=10 * 1024 * 1024, backupCount=5, encoding="utf-8"
)
file_log.setLevel(logging.DEBUG)
console = logging.StreamHandler()
console.setLevel(logging.WARNING)
formatter = logging.Formatter(
    "%(asctime)s %(filename)s:%(lineno)d %(levelname)s %(message)s"
)
for handler in (file_log, console):
    handler.setFormatter(formatter)
    logger.addHandler(handler)

logger.debug("准备数据")
logger.info("服务就绪")
logger.warning("空间不足")
```

在空目录中首次运行，`notes.log` 应有三行，终端只有一行。文件按 10 MiB 轮转，最多保留 5 个备份。把 `logger` 的级别调到 `INFO` 后，文件处理器即使仍是 `DEBUG` 也看不到调试记录。

## 字段与处理器速查

| 需求 | 格式字段或处理器 |
| --- | --- |
| 时间、日志级别、消息 | `%(asctime)s`、`%(levelname)s`、`%(message)s` |
| 记录器、文件、函数、行号 | `%(name)s`、`%(pathname)s`、`%(funcName)s`、`%(lineno)d` |
| 线程与进程 | `%(threadName)s`、`%(thread)d`、`%(process)d` |
| 标准错误流或单个文件 | `StreamHandler`、`FileHandler` |
| 按大小或按时间轮转 | `RotatingFileHandler`、`TimedRotatingFileHandler` |
| 系统日志、缓冲或队列 | `SysLogHandler`、`MemoryHandler`、`QueueHandler` |

## 用配置文件切换输出方式

将下面的配置另存为 `logger.conf`。`example01` 写普通文件，`example02` 写轮转文件。分开路径可以避免两个处理器同时管理同一个文件。

```ini
[loggers]
keys=root,example01,example02

[logger_root]
level=DEBUG
handlers=hand01,hand02

[logger_example01]
handlers=hand01,hand02
qualname=example01
propagate=0

[logger_example02]
handlers=hand01,hand03
qualname=example02
propagate=0

[handlers]
keys=hand01,hand02,hand03

[handler_hand01]
class=StreamHandler
level=INFO
formatter=form02
args=(sys.stderr,)

[handler_hand02]
class=FileHandler
level=DEBUG
formatter=form01
args=('myapp.log', 'a')

[handler_hand03]
class=handlers.RotatingFileHandler
level=INFO
formatter=form02
args=('rotating.log', 'a', 10*1024*1024, 5)

[formatters]
keys=form01,form02

[formatter_form01]
format=%(asctime)s %(filename)s[line:%(lineno)d] %(levelname)s %(message)s
datefmt=%a, %d %b %Y %H:%M:%S

[formatter_form02]
format=%(name)-12s: %(levelname)-8s %(message)s
datefmt=
```

```python
import logging
import logging.config

logging.config.fileConfig("logger.conf", disable_existing_loggers=False)
for name in ("example01", "example02"):
    logger = logging.getLogger(name)
    logger.debug("debug")
    logger.info("info")
    logger.warning("warning")
```

在空目录中运行，`myapp.log` 应有三行，`rotating.log` 有两行。不要加载不可信的日志配置。多个进程写同一个轮转文件时，可改成通过队列交给单个进程写入。

[Python 日志实践](https://docs.python.org/zh-cn/3/howto/logging-cookbook.html) · [原始笔记参考](http://blog.csdn.net/yatere/article/details/6655445)
