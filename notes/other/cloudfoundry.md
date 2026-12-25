# Cloud Foundry 应用启动排查

适用于已登录的 Cloud Foundry CLI。先确认目标组织和空间，以免把同名应用的日志混在一起。

```bash
cf target
cf apps
cf app my-app
cf events my-app
cf logs my-app --recent
```

将 `my-app` 替换为应用名。先从事件确认最近一次部署，再按同一时间检查日志。

| 现象 | 先确认 |
| --- | --- |
| 构建失败 | 构建包选择、运行时版本和依赖下载 |
| 启动后退出 | 启动命令、退出码、内存限制和应用日志 |
| 健康检查失败 | 应用是否监听环境提供的端口，健康路径是否匹配 |
| 实例运行但请求失败 | 路由映射、应用响应和依赖服务 |

恢复后核对预期实例数、运行实例数和真实路由响应。分享日志前清理令牌与连接串。

[应用健康排查](https://docs.cloudfoundry.org/devguide/deploy-apps/troubleshoot-app-health.html) · [CLI 参考](https://cli.cloudfoundry.org/en-US/v8/)
