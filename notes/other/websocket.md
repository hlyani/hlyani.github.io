# WebSocket 本地收发测试

先验证握手，再验证消息往返。服务端只监听本机，示例使用明文回环连接，不包含生产环境的认证与 TLS 配置。

## Python 服务端

用 `python -m pip install websocket-server` 安装[服务端依赖](https://pypi.org/project/websocket-server/)，将以下代码存为 `server.py`，运行 `python server.py`。

```python
from websocket_server import WebsocketServer


def connected(client, server):
    print("connected", client["id"])


def received(client, server, message):
    server.send_message(client, message[:200])


def disconnected(client, server):
    print("disconnected", client["id"])


server = WebsocketServer(host="127.0.0.1", port=9001)
server.set_fn_new_client(connected)
server.set_fn_message_received(received)
server.set_fn_client_left(disconnected)
server.run_forever()
```

## 浏览器客户端

将以下内容存为 `index.html`，在同一台电脑打开，点击按钮。收到 `hello world` 后连接会主动关闭。服务端只把前 200 个字符回给当前连接。

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<title>WebSocket 回显</title>
<button id="test">测试连接</button>
<output id="result"></output>
<script>
const button = document.querySelector("#test");
const result = document.querySelector("#result");
button.onclick = () => {
  button.disabled = true;
  result.textContent = "连接中";
  const ws = new WebSocket("ws://127.0.0.1:9001/");
  ws.onopen = () => ws.send("hello world");
  ws.onmessage = event => {
    result.textContent = event.data;
    ws.close();
  };
  ws.onerror = () => { result.textContent = "连接失败"; };
  ws.onclose = () => {
    button.disabled = false;
    if (result.textContent === "连接中") result.textContent = "连接已关闭，未收到消息";
  };
};
</script>
</html>
```

## 排查顺序

浏览器开发者工具中查看网络面板的 WS 请求。HTTP/1.1 握手成功应看到 `101`，随后能在消息列表中分别看到发送和收到的内容。握手失败时检查端口与服务进程，握手成功却无回显时检查服务端的消息回调。
