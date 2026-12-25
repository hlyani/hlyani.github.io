# Django 最小健康检查

在全新的开发目录中，用已安装的 Python 3 创建项目。以下以 macOS 或 Linux 为例。

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install Django
python -m django startproject config .
```

## 添加路由

编辑 `config/urls.py`，保留原有管理路由并添加健康检查。

```python
from django.contrib import admin
from django.http import JsonResponse
from django.urls import path

def health(request):
    return JsonResponse({"status": "ok"})

urlpatterns = [
    path("admin/", admin.site.urls),
    path("health/", health),
]
```

## 本地验证

```bash
python manage.py check
python manage.py migrate
python manage.py runserver 127.0.0.1:8000
```

另一终端执行 `curl -i http://127.0.0.1:8000/health/`。预期状态码 200，响应含 `"status": "ok"`。这里只检查请求能否进入应用；数据库和外部依赖需要独立检查。本地开发服务器不用于生产。

[Django 官方入门](https://docs.djangoproject.com/en/stable/intro/tutorial01/) · [Flask](flask.md)
