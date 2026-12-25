# Spark SQL 去重与分组

用 [ETL 练习](etl.md) 的三条明细，在已启动的 Spark SQL 会话中验证总金额。示例只创建会话临时视图。

```sql
CREATE OR REPLACE TEMP VIEW orders AS
SELECT * FROM VALUES
  (1, '北京', 1200), (2, '成都', 900), (1, '北京', 1200)
AS t(order_id, city, cents);
```

先按三列去重，再检测同一订单号是否仍有多条记录。下面的查询应返回零行；有冲突时先核查，停止后续汇总。

```sql
CREATE OR REPLACE TEMP VIEW clean_orders AS
SELECT DISTINCT order_id, city, cents FROM orders;

SELECT order_id, COUNT(*) AS variants
FROM clean_orders GROUP BY order_id HAVING COUNT(*) > 1;
```

```sql
SELECT city, COUNT(*) AS order_count, SUM(cents) AS total_cents
FROM clean_orders GROUP BY city ORDER BY city;
```

预期两个城市各一笔，共 2100 分。直接汇总原始表会得到 3300 分。用 `EXPLAIN` 查看执行计划，对照去重和聚合发生的位置。

[Spark 环境与资源配置](spark.md) · [Spark SQL 入门](https://spark.apache.org/docs/latest/sql-getting-started.html)
