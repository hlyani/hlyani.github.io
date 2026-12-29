# LangGraph 开发环境

## 一、创建环境

```bash
uv venv -p 3.13
```

macOS、Linux 的 Bash 或 Zsh 用 `source .venv/bin/activate`，Windows PowerShell 用 `.\.venv\Scripts\Activate.ps1`。执行 `python -c "import sys; print(sys.executable)"` 确认解释器位于项目的虚拟环境内。

## 二、创建示例并验证

```bash
uv pip install --upgrade "langgraph-cli[inmem]"
langgraph new ./demo --template react-agent-python
cd demo
uv pip install -e .
langgraph --help
```

按模板说明准备本地 `.env`，将它加入项目忽略列表。执行 `langgraph dev`，在启动日志中核对监听地址和加载的图。若找不到命令，先检查终端是否仍在使用上一步的虚拟环境。

## 三、可选模型和工具依赖

```bash
uv pip install langgraph langchain-community langchain-openai tavily-python
```

```bash
export TAVILY_API_KEY=""
export LANGCHAIN_TRACING_V2="true"
export LANGCHAIN_API_KEY=""
```

```bash
uv pip install langchain-deepseek
```

```python
import os
assert os.getenv("DEEPSEEK_API_KEY"), "未配置模型密钥"
```




```bash
uv pip install dashscope
```
