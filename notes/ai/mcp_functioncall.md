# MCP 与函数调用

模型通过函数调用给出工具名和参数，应用负责校验并执行。MCP 约定客户端如何发现和调用服务器提供的工具。两者可以配合，应用把 MCP 工具描述传给模型，再把经过检查的请求交给 MCP 客户端。

## 一、调用前的检查

以查询天气为例，模型提出城市名，客户端核对工具是否在允许列表、城市是否为字符串，再执行查询。遇到空值、未知工具、超时或服务不可用时返回明确错误。涉及写入或删除操作时单独确认目标和权限。

| 环节 | 要核对的内容 |
| --- | --- |
| 工具发现 | 工具名、输入结构、必填项与当前账号权限 |
| 工具执行 | 参数类型、超时、用户授权、是否允许重试 |
| 返回结果 | 区分业务数据与错误信息，不把返回文本当作新指令 |

本地子进程通常使用 stdio，标准输出留给协议消息，诊断信息写到标准错误。远程服务先核对双方支持的传输和鉴权方式，下面的 SSE 示例适用于旧项目。参考 [MCP 传输规范](https://modelcontextprotocol.io/specification/latest/basic/transports)。

## 二、新建练习项目

```bash
uv init mcp-demo -p 3.10
cd mcp-demo
uv add "mcp[cli]" httpx pypinyin openai lxml
uv run python -c "import mcp, httpx; print('ready')"
```

看到 `ready` 表示本地依赖导入成功。下面使用独立的示例仓库，请回到上级目录再克隆。配置中的相对路径以启动客户端时的工作目录为基准，桌面端可替换为自己的绝对路径。

## 三、天气工具示例

```bash
git clone https://gitee.com/hlyani/mcp.git
```

### stdio

```bash
cd mcp
uv --directory weather/client run stdio.py
```

```json
{
    "mcpServers": {
      "weather_stdio": {
        "disabled": false,
        "timeout": 60,
        "command": "uv",
        "args": [
          "--directory",
          "weather/server",
          "run",
          "stdio.py"
        ],
        "transportType": "stdio"
      }
    }
  }
```

### SSE（旧项目）

```bash
uv --directory weather/server run sse.py
```

```bash
uv --directory weather/client run sse.py
```

```json
{
    "mcpServers": {
      "weather_sse": {
        "disabled": false,
        "timeout": 60,
        "url": "http://localhost:8000/sse",
        "transportType": "sse"
      }
    }
  }
```
