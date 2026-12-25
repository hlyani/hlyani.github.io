# Storm 拓扑与计数核对

以词频统计为例，Spout 发出文本，拆词 Bolt 将文本拆成单词，计数 Bolt 更新每个单词的计数。按单词分组，让同一个键交给同一计数任务处理。

| 输入 | 拆词结果 | 累计结果 |
| --- | --- | --- |
| `red blue` | red、blue | red 1，blue 1 |
| `red` | red | red 2，blue 1 |

## 排查顺序

1. 检查 Spout 是否持续发送，区分输入停止和下游阻塞。
2. 对照各 Bolt 的处理延迟、失败数和待确认消息，定位积压环节。
3. 重放第二条消息。如果业务要求结果仍是 2，需要在写出端按事件 ID 去重或实现幂等更新。

[Storm 核心概念](https://storm.apache.org/releases/current/Concepts.html) · [使用 Flink SQL 对照统计](flink.md)
