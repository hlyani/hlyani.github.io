# systemd 服务启动方式与故障定位

## 服务起不来，先看哪一步失败

将 `example.service` 换成实际单元名。`cat` 用于核对主配置和覆盖文件，`show` 返回管理器当前使用的属性，日志中的第一条错误通常比最后的重启失败更有帮助。

```bash
unit=example.service
systemctl cat "$unit"
systemctl show "$unit" -p Type -p ActiveState -p SubState -p Result -p ExecMainStatus
journalctl -b -u "$unit" -n 50 --no-pager
```

## Type 对启动完成的定义

| Type | 何时继续启动后续单元 | 检查点 |
| --- | --- | --- |
| `simple` | 管理器创建服务进程后 | 程序应在前台运行，另查业务是否就绪 |
| `exec` | 主程序成功执行后 | 更容易发现可执行文件路径错误 |
| `oneshot` | 启动命令成功结束后 | 一次性任务可以成功退出，按需设置 `RemainAfterExit=yes` |
| `notify` | 收到应用发送的就绪通知后 | 应用必须实现通知协议 |
| `dbus` | 取得约定的总线名称后 | 核对 `BusName` |
| `forking` | 启动父进程退出后 | 传统后台进程要核对主 PID 与 `PIDFile` |
| `idle` | 类似 simple，但延迟启动以减少终端输出交错 | 不用于表达服务依赖顺序 |

修改单元文件后运行 `systemd-analyze verify /etc/systemd/system/example.service`。确认无误再用 `systemctl daemon-reload` 让管理器重读配置。是否重启业务需单独判断。需要按时间触发时另见 [cron](crontabs.md)。

[systemd.service 手册](https://man7.org/linux/man-pages/man5/systemd.service.5.html)
