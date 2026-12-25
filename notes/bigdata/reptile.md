# 网页数据提取与校验

先用本地样本测试结构提取，无需访问目标网站。下面的例子只收集带有 `href` 的锚点，并把相对链接转换为绝对地址。

```python
from html.parser import HTMLParser
from urllib.parse import urljoin

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        href = dict(attrs).get("href")
        if tag == "a" and href:
            self.urls.append(urljoin("https://example.com/", href))

parser = Links()
parser.feed('<a href="/docs">文档</a><a>没有链接</a>')
assert parser.urls == ["https://example.com/docs"]
```

## 按需求选工具

- 单次请求用 [urllib](../python/urllib2.md)，检查响应状态、编码和超时。
- 需要精确定位元素时用 [XPath](../python/xpath.md)，同时测试字段缺失和结果为空。
- 多页面任务用 [Scrapy](../python/scrapy.md)。事先核对站点规则、访问范围与限速，保存少量脱敏样本做回归测试。
