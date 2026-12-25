# Flink SQL 分组统计

在 SQL Client 中先用有界数据校验统计逻辑。下面的查询不依赖 Kafka 或外部表。

```sql
SELECT status_code, COUNT(*) AS hits
FROM (VALUES (200), (503), (200), (404)) AS events(status_code)
GROUP BY status_code;
```

最终结果中 200 出现两次，404 和 503 各一次。如果客户端显示更新记录，核对最终每个键的值，避免把中间结果重复相加。

## 接入实时数据前

- 确定需要全量累计还是最近五分钟。窗口统计还需约定时间列和迟到事件处理规则。
- 确认下游是否支持按键更新，测试重复数据和任务重启后计数是否一致。
- 用同一时间范围内的 [Spark SQL](spark_sql.md) 离线结果核对实时结果。

相关笔记：[Kafka](../other/kafka.md) · [ETL 去重](etl.md)
