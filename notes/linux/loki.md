# Loki 日志查询与排查

## 本机试用

仅绑定回环地址。以下命令用于短期试验，长期部署请固定镜像版本并配置存储、鉴权和保留周期。

```bash
docker run -d --name=loki -p 127.0.0.1:3100:3100 grafana/loki:latest
curl -fsS http://127.0.0.1:3100/ready
```

`/ready` 返回成功表明服务就绪。日志需要由采集端或应用写入。先核对有哪些标签，再按实际标签查询，避免把没有数据误判为服务故障。

```bash
curl -fsS http://127.0.0.1:3100/loki/api/v1/labels
curl -fsSG http://127.0.0.1:3100/loki/api/v1/query_range \
  --data-urlencode 'query={job="varlogs"} |= "timeout"' \
  --data-urlencode 'limit=10' --data-urlencode 'since=30m'
```

## 请求延迟升高时

1. 用 [Prometheus](prometheus.md) 找到延迟和错误率开始变化的时间，记录对应服务和命名空间。
2. 在 Loki 选同一时间段，按实际的命名空间、应用标签筛选。先看所有请求，再按 `timeout` 或具体请求 ID 过滤。
3. 对照 [HPA 与 KEDA](../docker/k8s_hpa.md) 的扩容事件和 Pod Ready 时间。若只有新 Pod 报错，检查启动和就绪探针。
4. 验证恢复时同时看延迟、错误率和日志是否回落。日志突然归零时，先检查采集端是否仍在工作。

[查询接口说明](https://grafana.com/docs/loki/latest/reference/loki-http-api/)
