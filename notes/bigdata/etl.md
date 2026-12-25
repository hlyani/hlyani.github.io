# ETL 入门：按订单号去重并核对金额

一批订单有三列，分别为订单号、城市、金额（分）。同一个订单可能被重复投递，只有三列完全一致时才视为重复。同一订单出现不同金额或城市时应先中止并核对来源。

## 用 Python 做最小验证

```python
from collections import Counter

rows = [(1, "北京", 1200), (2, "成都", 900), (1, "北京", 1200)]
orders = {}
for order_id, city, cents in rows:
    if order_id in orders and orders[order_id] != (city, cents):
        raise ValueError(f"订单冲突 {order_id}")
    orders[order_id] = (city, cents)

totals = Counter()
for city, cents in orders.values():
    totals[city] += cents
assert len(orders) == 2
assert sum(totals.values()) == 2100
print(dict(totals))
```

## 落表前检查

三条输入保留两笔订单，北京 1200 分，成都 900 分。重跑同一批次时按批次覆盖或按订单号更新，避免追加重复数据。记录输入数、有效数、异常数与总金额。

用相同数据验证 [Spark SQL](spark_sql.md)，或用 [Pandas](pandas.md) 在本机检查。
