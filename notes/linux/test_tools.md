# 性能测试工具与压测结果

## 一、ab（Apache Benchmark）

```bash
apt -y install apache2-utils
```

## 二、先检查响应，再比较并发

仅在自己的隔离测试服务上操作。确认测试路径返回预期内容，先以小并发验证。`-n` 是总请求数，`-c` 是并发量。

```bash
curl -I http://127.0.0.1:8080/index1.html
ab -n 20 -c 2 http://127.0.0.1:8080/index1.html
```

## 三、如何读历史结果

原练习的参数是 `-n 1000 -c 100`，下方实际日志是另一轮 5000 次请求、1000 并发的测试。688 次失败占 13.76%，不能直接把 2148.98 请求/秒当成成功吞吐。核对响应码、长度、失败原因和 P95，再比较相同条件下的结果。

```text
Server Software:        nginx/1.10.2 (服务器软件名称及版本信息)
Server Hostname:        192.0.2.106(服务器主机名)
Server Port:            80 (服务器端口)
Document Path:          /index1.html. (供测试的URL路径)
Document Length:        3721 bytes (供测试的URL返回的文档大小)
Concurrency Level:      1000 (并发数)
Time taken for tests:   2.327 seconds (压力测试消耗的总时间)
Complete requests:      5000 (完成的总次数)
Failed requests:        688 (失败的请求数)
Write errors:           0 (网络连接写入错误数)
Total transferred:      17402975 bytes (传输的总数据量)
HTML transferred:       16275725 bytes (HTML文档的总数据量)
Requests per second:    2148.98 [#/sec] (mean) (平均每秒的请求数) 这个是非常重要的参数数值，服务器的吞吐量 
Time per request:       465.338 [ms] (mean) (所有并发用户(这里是1000)都请求一次的平均时间)
Time per request:    0.247 [ms] (mean, across all concurrent requests)（原始摘录，与本轮总时长不符）
Transfer rate:          7304.41 [Kbytes/sec] received 每秒获取的数据长度 (传输速率，单位：KB/s)
...
Percentage of the requests served within a certain time (ms)
  50%    347  ## 50%的请求在347ms内返回 
  66%    401  ## 66%的请求在401ms内返回
  75%    431
  80%    516
  90%    600
  95%    846
  98%   1571
  99%   1593
 100%   1619 (longest request)

其他Linux系统的性能指标，如CPU负载、内存使用、网络带宽等。
```

按总时长除以完成请求数重算，`2.327 × 1000 / 5000 ≈ 0.465 ms`。这个值表示并发下平均每完成一个请求所花的时间，不能代替单次请求延迟。网关侧的长时间测试见 [APISIX 压测](../docker/apisix_tuning.md)。
