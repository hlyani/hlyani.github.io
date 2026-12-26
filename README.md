# harley的技术笔记

记录 Linux 运维、容器与云平台、开发工具和 AI 应用的配置方法与排障过程。

## 从一个问题开始

| 我想解决的问题 | 先看这里 | 接着检查 |
| --- | --- | --- |
| 安装依赖慢、镜像拉不下来 | [终端和服务代理](notes/proxy.md) | [pip 与 uv](notes/pip.md) · [Linux 换源](notes/linux_source.md) · [containerd](notes/docker/containerd.md) |
| Pod 启动失败或一直未就绪 | [Pod 状态与报错排查](notes/docker/k8s_troubleshooting.md) | [资源清单](notes/docker/k8s_yaml.md) · [日志](notes/linux/loki.md) |
| Docker 磁盘空间不足 | [容量与 inode](notes/docker/docker.md#磁盘空间不足) | [镜像分层](notes/docker/overlay2.md) |
| 网关返回错误或延迟升高 | [独立验证后端](notes/docker/gateway_demo.md) | [APISIX 路由](notes/docker/apisix.md) · [监控指标](notes/linux/prometheus.md) |
| 给 Kubernetes 提供持久存储 | [Ceph 健康检查](notes/ceph/ceph.md) | [CSI 接入](notes/docker/k8s_ceph.md) |
| 搭建本地开发环境 | [Git](notes/git.md) · [Conda](notes/linux/conda.md) | [Python](notes/python/python.md) · [Node.js](notes/nodejs.md) |
| 让开发助手调用工具 | [MCP 与函数调用](notes/ai/mcp_functioncall.md) | [开发助手配置](notes/ai/opencode.md) · [本地模型](notes/ai/ollama_vllm.md) |

## 使用说明

按 `/`、`⌘ K` 或 `Ctrl K` 搜索标题、命令和错误信息，用方向键选择，回车跳到匹配章节。长文可从顶部的「本页目录」定位当前小节。旧版本的实操记录保留了当时的环境与限制。执行前请核对版本、架构、命名空间和目标地址，涉及证书、磁盘或数据的操作先验证备份和恢复流程。

## 维护这本笔记

在 `source` 分支编辑 `notes/` 下的 Markdown，图片放在 `imgs/`，新页面登记到 `SUMMARY.md`。每篇保留一个主标题，注明适用版本、前提、验证方式与预期结果。密钥使用占位符，部署步骤写清回退方法。

使用 Node.js 24，在仓库根目录运行：

```bash
npm ci --ignore-scripts
npm run check
npm run build
npm run dev
```

本地预览地址以终端输出为准。构建目录为 `_book/`，无需手工提交。详见 [HonKit 构建](notes/other/gitbook.md)、[GitHub Pages 发布](notes/other/github_pages.md) 与 [GitHub 源码](https://github.com/hlyani/hlyani.github.io/tree/source)。

> I always forget to tell you that how lucky I am to encounter you.
