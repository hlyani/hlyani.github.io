# Ruff 检查与 pre-commit 配置

## 一、配置

`pyproject.toml` 中的 `[tool.ruff]` 设置目标 Python 和行宽，`[tool.ruff.lint]` 选择检查规则。下面是一个项目的完整配置。只使用 Ruff 时无需一并引入其他工具。先用 `ruff check .` 查看诊断，用 `ruff format --check .` 预览格式差异。参阅 [Ruff 配置文档](https://docs.astral.sh/ruff/configuration/)。

```toml
[build-system]
requires = ["hatchling>=1.27.0"]
build-backend = "hatchling.build"

[project]
name = "aaa"
version = "1.0.0"
description = "project"
readme = "README.md"
requires-python = ">=3.12"
dependencies = [
    "mcp>=1.13.1",
]

[dependency-groups]
dev = [
  "black>=25.11.0",
  "ruff>=0.8.0",
  "pre-commit>=4.5.0",
  "hatchling>=1.27.0",
  "pytest",
  "pytest-cov",
  "pytest-asyncio"
]

[tool.pytest.ini_options]
testpaths = ["tests"]
python_files = ["test_*.py"]
addopts = "-v --cov=src --cov-report=term-missing"
filterwarnings = ["ignore::DeprecationWarning", "ignore::UserWarning"]

[tool.coverage.report]
fail_under = 25

[tool.hatch.build.targets.wheel]
packages = ["src"]

# === 代码质量工具配置 ===

[tool.black]
line-length = 88
target-version = ["py312"]
include = '\.pyi?$'
extend-exclude = '''
^/build/
^/dist/
^/.venv/
^/venv/
'''

[[tool.uv.index]]
name = "tsinghua"
url = "https://pypi.tuna.tsinghua.edu.cn/simple"
default = true

[tool.ruff]
target-version = "py312"
line-length = 88

[tool.ruff.lint]
select = [
    "E",    # pycodestyle errors (代码错误)
    "W",    # pycodestyle warnings (代码警告)
    "F",    # pyflakes (未使用导入、未定义变量等)
    "I",    # isort (导入排序)
    "B",    # flake8-bugbear (潜在bug)
    "C4",   # flake8-comprehensions (列表推导式优化)
    "UP",   # pyupgrade (Python升级建议)
    "SIM",  # flake8-simplify (代码简化)
    # "T20",  # flake8-print (print语句检查)
    "RET",  # flake8-return (返回语句优化)
    # "PTH",  # flake8-use-pathlib (pathlib使用建议)
]
ignore = [
    "E501",  # 行宽由格式化工具控制
    "B008",  # 函数默认参数中不允许函数调用
    "C901",  # 函数复杂度过高
    "RET504", # 不必要的赋值后再返回
    "SIM108",   
    "SIM112",   
    "SIM115",
    "E741",  # 避免使用l、O、I作为变量名
    "B006",
    "F811",
]
fixable = [
    "E", "W", "F", "I", "UP", "SIM", "C4", "RET", "F841"
]

# 文件级忽略规则
per-file-ignores = { "__init__.py" = ["F401"], "agent_manager.py" = ["F401"] }

# 导入排序配置
[tool.ruff.lint.isort]
known-first-party = ["src"]
known-third-party = ["langchain", "langgraph", "pydantic", "fastapi"]
section-order = ["future", "standard-library", "third-party", "first-party", "local-folder"]

# 规则特定配置
[tool.ruff.lint.flake8-bugbear]
extend-immutable-calls = ["fastapi.Depends", "fastapi.Query"]

[tool.ruff.lint.pyupgrade]
keep-runtime-typing = true


```

## 二、接入 pre-commit

在仓库根目录创建 `.pre-commit-config.yaml`。这个配置只报告问题。导入排序由前面的 `I` 规则检查，`ruff-format` 用于检查整体格式。

```yaml
repos:
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.14.10
    hooks:
      - id: ruff-check
      - id: ruff-format
        args: [--check]
```

## 三、安装与验证

以下步骤使用已有虚拟环境。若项目已经通过 uv 锁定开发依赖，优先沿用锁文件，并通过 `uv run` 调用命令。

```bash
python -m pip install ruff==0.14.10 pre-commit
pre-commit validate-config
pre-commit run --all-files
```

确认规则和结果符合预期后执行 `pre-commit install` 安装本地 Git 钩子。日常用 `pre-commit run` 检查暂存文件。更新钩子版本时同步核对本地 Ruff 版本。

需要改写文件时分开执行 `ruff check --fix .` 和 `ruff format .`，用 `git diff` 审阅改动后再跑测试。若项目继续用 Black 负责格式化，移除 `ruff-format` 钩子，仅启用 Ruff 规则检查。
