# OpenCode、Claude Code 与 Codex 配置

把通用行为放在用户级配置，仓库约定随项目保存。初始化后用 `git status --short` 检查新文件，排除令牌和仅本机可用的路径。指令示例见[助手模板](assistant_templates.md)。

## 一、安装

```bash
npm install -g opencode-ai
opencode version
```

```bash
npx oh-my-opencode install
```

## 二、初始化

### 1.项目初始化

```bash
mkdir workspace
cd workspace
mkdir -p .opencode/skills
```

```bash
cat > AGENTS.md <<'EOF'
# AI 助手工作手册
## 身份
你是我的 AI 助手，帮我处理日常工作。
## 规则
1. 不确定就问我
2. 修改文件前先确认
EOF
```

### 2.配置初始化

> C:\Users\<用户名>\.config\opencode\opencode.json

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": [
    "oh-my-opencode@latest"
  ],
  "provider": {
    "ark": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "volcengine",
      "options": {
        "baseURL": "https://ark.cn-beijing.volces.com/api/coding/v3",
        "apiKey": "xxxx"
      },
      "models": {
        "ark-code-latest": {
          "name": "ark-code-latest"
        },
        "doubao-seed-2.0-code": {
          "name": "doubao-seed-2.0-code"
        }
      }
    }
  }
}
```



## 三、Claude Code

### 1.安装

```bash
npm install -g @anthropic-ai/claude-code
```

### 2.配置

> C:\Users\<用户名>\.claude\settings.json

```json
{
  "autoUpdatesChannel": "latest",
  "env": {
    "ANTHROPIC_AUTH_TOKEN": "xxxxx",
    "ANTHROPIC_BASE_URL": "https://ark.cn-beijing.volces.com/api/coding",
    "ANTHROPIC_MODEL": "doubao-seed-code"
  }
}
```

> C:\Users\<用户名>\.claude\.claude.json

```json
{
  "hasCompletedOnboarding": true
}
```

## 四、codex

> ~/.codex/config.toml

> export CUSTOM_API_KEY=<你的API密钥>

```toml
model = "gpt-5.5"
model_reasoning_effort = "medium"
model_provider = "custom"

[model_providers.custom]
name = "custom"
base_url = "https://api.aaa.com/api/v1"
env_key = "CUSTOM_API_KEY"
```

> ~/.codex/.env

```text
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890
ALL_PROXY=http://127.0.0.1:7890
NO_PROXY=localhost,127.0.0.1,::1
```

## 五、其他

### 1.ark-helper

```bash
curl -fsSL https://lf3-static.bytednsdoc.com/obj/eden-cn/ylwslo-yrh/ljhwZthlaukjlkulzlp/install.sh | sh
```

```bash
ark-helper --version
```

### 2.技能与助手配置

[查看简版和完整版工作规范模板](assistant_templates.md)
