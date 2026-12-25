# Flume 本地采集验证

旧版 Flume 环境中，一个 Agent 可以把 Source 收到的事件写入 Channel，再由 Sink 发出。先用本机端口和日志输出验证链路，避免把测试数据写进正式仓库。

将下列内容保存为 `demo.conf`。

```ini
a1.sources = input
a1.channels = buffer
a1.sinks = output
a1.sources.input.type = netcat
a1.sources.input.bind = 127.0.0.1
a1.sources.input.port = 44444
a1.sources.input.channels = buffer
a1.channels.buffer.type = memory
a1.sinks.output.type = logger
a1.sinks.output.channel = buffer
```

```bash
flume-ng agent --conf conf --conf-file demo.conf --name a1 -Dflume.root.logger=INFO,console
```

另一终端执行 `printf 'flume-demo\n' | nc 127.0.0.1 44444`。检查接收确认和 Agent 事件日志。没有事件时先核对 Agent 名、端口与 Channel 绑定。内存 Channel 只适合本例，进程退出可能丢失未送达数据。

[Flume 用户指南](https://flume.apache.org/FlumeUserGuide.html) · [Hadoop](hadoop.md)
