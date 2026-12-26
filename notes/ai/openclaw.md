# OpenClaw 安装与配置

本文记录一次特定版本的安装。先确定运行在宿主机还是容器里，再在实际运行环境中执行 `node -v`。首次测试只连接测试工作区，确认配置目录可持久化，再启用外部消息渠道。

## 一、安装

nodejs > 22

```
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
nvm install 25
nvm -v
```

```
docker pull node:25.5.0-alpine3.23
```

```
npm install -g openclaw@latest
```

## 二、初始化

```
moltbot onboard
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
      "workspace": "C:\\Users\\Admin\\openclaw",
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
      "token": "aaa"
    }
  }
}
```

## 三、启动

```
openclaw gateway --token aaa
```

```
http://localhost:18789/?token=aaa
```

## 四、其他

```
export http_proxy=http://127.0.0.1:7890
export https_proxy=http://127.0.0.1:7890
export HTTP_PROXY=http://127.0.0.1:7890
export HTTPS_PROXY=http://127.0.0.1:7890
export NODE_OPTIONS="--use-env-proxy"
```

```
npm config set proxy http://127.0.0.1:7890
npm config set https-proxy http://127.0.0.1:7890
```

```
npm config set registry https://registry.npmmirror.com
```

```
npm uninstall -g moltbot
npm install -g moltbot@latest
npm list -g --depth=0
```

```
openclaw config set models.providers.local.apiKey "aa"
```

```
openclaw reset --scope full --yes
```

```
ssh -R 9999:localhost:8888 user@你的本机IP
```

```dockerfile
FROM node:25.5.0-alpine3.23

ARG http_proxy=http://127.0.0.1:7890
ENV http_proxy=$http_proxy
ENV https_proxy=$http_proxy
ENV HTTP_PROXY=$http_proxy
ENV HTTPS_PROXY=$http_proxy

RUN apk update && apk add git && npm config set registry https://registry.npmmirror.com && npm i -g clawdbot
```

```
docker run -it --rm \
-e HTTP_PROXY=http://127.0.0.1:7890 \
-e HTTPS_PROXY=http://127.0.0.1:7890 \
-e NODE_OPTIONS="--use-env-proxy" \
-v /hl/openclaw/openclaw_conf:/root/.openclaw \
-p 18789:18789 \
openclaw_base:1.0.0 sh
```

```
帮我安装插件，指令是：openclaw plugins install @m1heng-clawd/feishu
```
