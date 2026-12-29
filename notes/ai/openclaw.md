# OpenClaw 安装与配置

本文记录一次特定版本的安装。先确定运行在宿主机还是容器里，再在实际运行环境中执行 `node -v`。首次测试只连接测试工作区，确认配置目录可持久化，再启用外部消息渠道。

## 一、安装

Node.js ≥ 22（本次记录时的要求）。

> 版本提示：当前官方文档要求 Node 24.16.0+（24.x）或 26.1.0+，Node 22/23/25 已不再支持；下文 `nvm install 25` 与 node:25 镜像为当时记录，新装请改用受支持版本。见 [Node.js 要求](https://docs.openclaw.ai/install/node)。

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
nvm install 25
nvm -v
```

```bash
docker pull node:25.5.0-alpine3.23
```

```bash
npm install -g openclaw@latest
```

## 二、初始化

项目曾名 Clawdbot / Moltbot，CLI 与 npm 包现已统一为 openclaw；`moltbot`、`clawdbot` 命令对应旧版本。

```bash
openclaw onboard
```

配置

~/.openclaw/openclaw.json

```json
{
  "meta": {
    "lastTouchedVersion": "2026.1.24-3",
    "lastTouchedAt": "2026-01-29T01:42:18.692Z"
  },
  "wizard": {
    "lastRunAt": "2026-01-29T01:13:03.344Z",
    "lastRunVersion": "2026.1.24-3",
    "lastRunCommand": "onboard",
    "lastRunMode": "remote"
  },
  "models": {
    "mode": "merge",
    "providers": {
      "local": {
        "baseUrl": "https://api.scnet.cn/api/llm/v1",
        "apiKey": "APIKEY",
        "api": "openai-completions",
        "models": [
          {
            "id": "Qwen3-30B-A3B",
            "name": "Qwen3-30B-A3B",
            "reasoning": false,
            "input": [
              "text"
            ],
            "cost": {
              "input": 0,
              "output": 0,
              "cacheRead": 0,
              "cacheWrite": 0
            },
            "contextWindow": 196608,
            "maxTokens": 8192
          }
        ]
      }
    }
  },
  "agents": {
    "defaults": {
      "model": {
        "primary": "local/Qwen3-30B-A3B"
      },
      "models": {
        "local/Qwen3-30B-A3B": {}
      },
      "workspace": "C:\\Users\\<用户名>\\openclaw",
      "compaction": {
        "mode": "safeguard"
      },
      "maxConcurrent": 4,
      "subagents": {
        "maxConcurrent": 8
      }
    }
  },
  "messages": {
    "ackReactionScope": "group-mentions"
  },
  "commands": {
    "native": "auto",
    "nativeSkills": "auto"
  },
  "gateway": {
    "port": 18789,
    "mode": "local",
    "bind": "lan",
    "controlUi": {
      "allowInsecureAuth": true
    },
    "tailscale": {
      "mode": "off",
      "resetOnExit": false
    },
    "remote": {
      "url": "ws://0.0.0.0:18789",
      "token": "YOUR_GATEWAY_TOKEN"
    }
  }
}
```

配置中的 `0.0.0.0` 是监听地址写法；客户端连接 `gateway.remote.url` 时应使用实际主机 IP 或域名。

## 三、启动

```bash
openclaw gateway --token YOUR_GATEWAY_TOKEN
```

```text
http://localhost:18789/?token=YOUR_GATEWAY_TOKEN
```

## 四、其他

```bash
export http_proxy=http://127.0.0.1:7890
export https_proxy=http://127.0.0.1:7890
export HTTP_PROXY=http://127.0.0.1:7890
export HTTPS_PROXY=http://127.0.0.1:7890
export NODE_OPTIONS="--use-env-proxy"
```

```bash
npm config set proxy http://127.0.0.1:7890
npm config set https-proxy http://127.0.0.1:7890
```

```bash
npm config set registry https://registry.npmmirror.com
```

```bash
# 历史包名迁移记录；新装直接使用 openclaw
npm uninstall -g moltbot
npm install -g moltbot@latest
npm list -g --depth=0
```

```bash
openclaw config set models.providers.local.apiKey "YOUR_API_KEY"
```

```bash
openclaw reset --scope full --yes
```

```bash
ssh -R 9999:localhost:8888 user@你的本机IP
```

```dockerfile
FROM node:25.5.0-alpine3.23

ARG http_proxy=http://127.0.0.1:7890
ENV http_proxy=$http_proxy
ENV https_proxy=$http_proxy
ENV HTTP_PROXY=$http_proxy
ENV HTTPS_PROXY=$http_proxy

RUN apk update && apk add git && npm config set registry https://registry.npmmirror.com && npm i -g openclaw
```

```bash
docker run -it --rm \
-e HTTP_PROXY=http://127.0.0.1:7890 \
-e HTTPS_PROXY=http://127.0.0.1:7890 \
-e NODE_OPTIONS="--use-env-proxy" \
-v /path/to/openclaw_conf:/root/.openclaw \
-p 18789:18789 \
openclaw_base:1.0.0 sh
```

安装飞书插件示例（可直接发给助手执行）：

```bash
openclaw plugins install @m1heng-clawd/feishu
```
