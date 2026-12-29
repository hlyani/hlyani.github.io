# Prometheus 监控与 PromQL 查询

查不到业务指标时，先查询 `up`。目标存在但值为 0 表示最近一次抓取失败，完全没有该序列时再检查服务发现和标签筛选。关联应用日志见 [Loki](loki.md)。

[https://prometheus.io/docs/prometheus/latest/querying/basics/](https://prometheus.io/docs/prometheus/latest/querying/basics/)

[https://prometheus.io/docs/prometheus/latest/querying/api/](https://prometheus.io/docs/prometheus/latest/querying/api/)

## 一、PromQL

### 1、选择器

* =    与字符串匹配
* !=   与字符串不匹配
* =~  与字符串正则匹配
* !~   与字符串正则不匹配

```text
http_requests_total{handler=~"/api/v1/.*"}
```

### 2、范围查询

> ms, s, m, h, d, w, y

```text
http_requests_total[5m]
```

### 3、时间位移

> 查询的时间范围分别前移 5分钟

```text
node_filesystem_free_bytes{mountpoint="/data00"} offset 5m
```

### 4、操作符

[https://prometheus.io/docs/prometheus/latest/querying/operators/](https://prometheus.io/docs/prometheus/latest/querying/operators/)

> +, -, *, /, %, ^

> ==, !=, >, <, >=, <=

> and, or, unless

> 向量匹配：on, ignoring；多对一/一对多修饰：group_left, group_right

> 另有 atan2 等二元函数（按弧度计算）

### 5、聚合操作

|     函数     |                  说明                  |
| :----------: | :------------------------------------: |
|     sum      |                  求和                  |
|    count     |                  计数                  |
| count_values |              对value计数               |
|     min      |                 最小值                 |
|     max      |                 最大值                 |
|     avg      |                 平均值                 |
|    stddev    |                 标准差                 |
|    stdvar    |                  方差                  |
|   bottomk    |               后n条时序                |
|     topk     |               前n条时序                |
|   quantile   |                 分位数                 |

> `@` 不是聚合函数，而是修改即时/范围向量计算时间的修饰符（见下文示例）；`atan2` 是二元函数，见操作符一节。

> without用于从计算结果中移除列举的标签，而保留其它标签。
>
> by则正好相反，结果向量中只保留列出的标签，其余标签则移除。

```text
sum(http_requests_total) without (instance)
等价于（假设其余标签恰为 code,handler,job,method）
sum(http_requests_total) by (code,handler,job,method)
```

```text
# 获取HTTP请求数前5位的时序样本数据
topk(5, http_requests_total)
```

```text
# quantile用于计算当前样本数据值的分布情况quantile(φ, express)其中0 ≤ φ ≤ 1。
例如，当φ为0.5时，即表示找到当前样本数据中的中位数：
quantile(0.5, http_requests_total)
```

```text
count by (namespace) (kube_pod_container_resource_limits{resource="cpu"})
sum by (node) (node_memory_MemTotal_bytes - node_memory_MemAvailable_bytes)
```

```text
sum(http_requests_total{method="GET"} @ 1609746000)
```

```text
rate(http_requests_total[5m])[30m:1m]
```

```text
sum(apisix_http_requests_total)[1h:]
```

### 6、常用方法

[https://prometheus.io/docs/prometheus/latest/querying/functions/](https://prometheus.io/docs/prometheus/latest/querying/functions/)

#### 1、increase

> 获取区间向量中第一个样本和最后一个样本，并返回其增长量（会做外推，并自动处理计数器重置）。仅适用于 Counter。

获取 HTTP 请求数 5 分钟内的增长量：

```text
increase(http_requests_total{job="apiserver"}[5m])
```

#### 2、rate、irate

> rate 计算区间向量在时间窗口内平均增长速率，会自动处理计数器重置（单调性中断）。
>
> irate 基于区间内最后两个样本计算瞬时增长率。
>
> rate 与 irate 函数仅适用于 Counter 类型的 Metrics。

获取 HTTP Request 请求5 分钟内的变化率。

```text
rate(http_requests_total{status="200", method="GET"}[5m])

irate(http_requests_total{status="200", method="GET"}[5m])
```

#### 3、delta、idelta

> delta 计算一个区间向量的第一个元素和最后一个元素之间的差值（适用于 Gauge）。
>
> idelta与delta函数类似，不同的是它计算最新的2个样本之间的差值。

获取最近两个小时 CPU 的温度差值。

```text
delta(cpu_temp_celsius{host="zeus"}[2h])
```

#### 4、histogram_quantile

> 计算分位数

计算延迟的 P99 值。

```text
histogram_quantile(0.99 , rate(prometheus_tsdb_compaction_chunk_range_bucket[5m]))
```

#### 5、absent

> 一般用于验证 样本是否存在，如果存在则返回空，如果不存在，则返回 1。

确认节点中 node exporter 是否存在。

```text
absent(up{job="node-exporter", instance="127.0.0.1:9100"})
```

#### 6、abs、ceil、floor

> abs() 绝对值
>
> ceil() 向上取整
>
> floor() 向下取整

#### 7、label_replace

> 动态标签替换

```text
label_replace(node_boot_time_seconds{instance="<node-ip>:9100"},"node","$1","instance","(.*):9100")
```

```text
label_replace(up, "host", "$1", "instance",  "(.*):.*")
```

```text
label_replace(apisix_http_status,"path","$0","matched_uri",".*")
```

#### 8、label_join

```text
label_join(up{job="api-server",src1="a",src2="b",src3="c"}, "foo", ",", "src1", "src2", "src3")
```

#### 9、time

> 当前时间戳

```text
(time()-node_boot_time_seconds)/60/60/24
```

#### 10、group_right/group_left

```text
a * on (foo, bar) b
```

```text
a * ignoring (baz) b
```

```text
a * on (foo, bar) group_left(baz) b
```

```text
kube_node_info * on (node) group_right() kube_node_status_condition{condition="Ready",status="true"} * on (node) group_right() label_replace(node_boot_time_seconds,"node","$1","instance","(.*):9100")
```

以下 APISIX 入口指标示例配合 [APISIX 安装与路由验证](../docker/apisix.md) 使用，指标含义见该篇。

```text
(sum(label_replace(label_replace(apisix_http_status,"host","$0","matched_host",".*"),"path","$0","matched_uri",".*")) by (code,path,host)) * on (host,path) group_left(service_name,ingress,namespace,service_port) (kube_ingress_path)
```

```text
(sum(label_replace(label_replace(apisix_http_status,"host","$0","matched_host",".*"),"path","$1","matched_uri","(/[^/.]*).*")) by (code,path,host)) * on (host,path) group_left(service_name,ingress,namespace,service_port) (kube_ingress_path)
```

```text
(sum(label_replace(apisix_http_status{code!="200"}, "host", "$0", "matched_host", ".*")) by (host) * on (host) group_left(ingress,namespace,path,service_name,service_port) kube_ingress_path{service_name="httpbin"}) - 
 (sum(label_replace(apisix_http_status{code!="200"} offset 15s, "host", "$0", "matched_host", ".*")) by (host) * on (host) group_left(ingress,namespace,path,service_name,service_port) kube_ingress_path{service_name="httpbin"})
```

```text
(sum(label_replace(increase(apisix_http_status[30s]), "host", "$0", "matched_host", ".*")) by (host) * on (host) group_left(ingress,namespace,path,service_name,service_port) kube_ingress_path{service_name="httpbin"})
```

```text
(sum(label_replace(apisix_http_status{code!="200"}, "host", "$0", "matched_host", ".*")) by (host) * on (host) group_left(service_name) kube_ingress_path{service_name="default-svc-infer01"} or sum(kube_ingress_path{service_name="default-svc-infer01"}*0) by (host,service_name)) - (sum(label_replace(apisix_http_status{code!="200"} offset 1d, "host", "$0", "matched_host", ".*")) by (host) * on (host) group_left(service_name) kube_ingress_path{service_name="default-svc-infer01"} or sum(kube_ingress_path{service_name="default-svc-infer01"}*0) by (host,service_name))
```

#### 11、vector

```text
apisix_http_status or vector(0)
```

### 7、常用指标

#### 1、QPS，Queries Per Second 每秒查询率

```text
sum(label_replace(rate(apisix_http_status[30s]), "host", "$0", "matched_host", ".*")) by (host) * on (host) group_left(ingress,namespace,path,service_name,service_port) kube_ingress_path{service_name="httpbin"}
```

#### 2、RT，Response Time 响应时间

过去5分钟内第90个百分位数的请求延迟（P90 是分位数，不是平均值）：

```text
histogram_quantile(0.90, sum(rate(apisix_http_latency_bucket{type="request"}[5m])) by (le))
```

`{le="+Inf"}` 是一个特殊的标签选择器，用于选择直方图中所有桶（bucket）

le  less than or equal to, <=

+Inf 正无穷大的“溢出”桶

## 二、HTTP API

[https://prometheus.io/docs/prometheus/latest/querying/api/](https://prometheus.io/docs/prometheus/latest/querying/api/)

```bash
curl -G 'http://192.168.0.127:32070/api/v1/query_range' \
--data-urlencode 'query=sum(apisix_http_requests_total)' \
--data-urlencode 'start=2024-07-15T20:10:30.781Z' \
--data-urlencode 'end=2024-07-15T20:10:30.781Z' \
--data-urlencode 'step=15s'
```

## 三、自定义metric

```bash
go get github.com/prometheus/client_golang/prometheus
go get github.com/prometheus/client_golang/prometheus/promhttp
```

```go
package main
 
import (
    "net/http"
 
    "github.com/prometheus/client_golang/prometheus"
    "github.com/prometheus/client_golang/prometheus/promhttp"
)
 
// 定义计数器
var requestTotal = prometheus.NewCounterVec(
    prometheus.CounterOpts{
        Name: "http_requests_total",
        Help: "Number of get requests.",
    },
    []string{"code"},
)
 
func main() {
    // 注册指标
    prometheus.MustRegister(requestTotal)
 
    // 使用http.HandleFunc来处理metrics请求
    http.Handle("/metrics", promhttp.Handler())
 
    // 你的业务逻辑
    // ...
 
    // 启动HTTP服务器
    http.ListenAndServe(":8080", nil)
}
```

`vim prometheus-configmap.yaml`

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: prometheus-config
data:
  prometheus.yml: |
    global:
      scrape_interval: 15s
    scrape_configs:
      - job_name: 'my-custom-metrics'
        static_configs:
          - targets: ['localhost:8080']
```

## 四、kube-state-metrics

[https://github.com/kubernetes/kube-state-metrics/blob/main/docs/metrics/cluster/node-metrics.md](https://github.com/kubernetes/kube-state-metrics/blob/main/docs/metrics/cluster/node-metrics.md)

### 1、允许采集 labels/annotations

`vim kubeasz/roles/kube-prometheus-stack/files/kube-prometheus-stack/charts/kube-state-metrics/values.yaml`

```yaml
...
extraArgs: ["--metric-labels-allowlist=nodes=[*]", "--metric-annotations-allowlist=nodes=[*]"]
...
```

```text
--metric-labels-allowlist=pods=[*]
```

```text
--metric-labels-allowlist=nodes=[*],pods=[*],persistentvolumeclaims=[*],deployments=[*],statefulsets=[*],configmaps=[*],secrets=[*],services=[*],replicasets=[*]
```

```text
--metric-labels-allowlist=*=[*]
```

```text
--metric-annotations-allowlist=pods=[*]
```

```text
--metric-labels-allowlist=pods=[*],nodes=[node,failure-domain.beta.kubernetes.io/zone,topology.kubernetes.io/zone]
```

### 2、查询指标

端口以实际部署为准：kube-state-metrics 自身 metrics 默认 8080，下例 9090/30127 为 Prometheus 查询入口（或端口转发）。

```bash
curl 'http://127.0.0.1:9090/metrics'
```

```bash
curl -G 'http://127.0.0.1:9090/api/v1/query' \
--data-urlencode 'query=count(kube_node_status_condition{condition="Ready", status="false"})/count(kubelet_node_name)*100'
```

```bash
curl -G 'http://127.0.0.1:30127/api/v1/query_range' \
--data-urlencode 'query=sum(apisix_http_requests_total)' \
--data-urlencode 'start=1721062917' \
--data-urlencode 'end=1721116919' \
--data-urlencode 'step=15s'
```

### 3、其他

```text
--metric-denylist=kube_deployment_spec_.*
```