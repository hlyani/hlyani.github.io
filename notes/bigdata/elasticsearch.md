# Elasticsearch 集群健康检查

在有查看权限的 Kibana Dev Tools 中执行以下只读查询，先查整个集群，再定位未分配的分片。

```text
GET /_cluster/health
GET /_cat/indices?v&h=health,index,pri,rep,docs.count
GET /_cat/shards?v&h=index,shard,prirep,state,unassigned.reason
```

| 状态 | 排查方向 |
| --- | --- |
| green | 主分片和副本分片均已分配。若查询仍慢，单独检查延迟和资源负载 |
| yellow | 主分片已就绪，存在未分配的副本。先核对节点数和副本数 |
| red | 至少有主分片未分配。先定位受影响的索引，检查节点、磁盘和恢复记录 |

单节点环境容易出现副本无法分配的情况。不要仅为变绿就删除索引或强制分配主分片。恢复后重新核对主分片状态、文档数量和关键查询。

[集群健康接口](https://www.elastic.co/docs/api/doc/elasticsearch/operation/operation-cluster-health)
