# NGINX 代理与服务配置

## 一、介绍

### 正向代理

![forward_proxy](../../imgs/forward_proxy.jpg)

### 反向代理

![reverse_proxy](../../imgs/reverse_proxy.jpg)

由于不能直接访问google，那么可以借助VPN来实现，这就是一个简单的正向代理的例子。可以发现，正向代理“代理”的是客户端，而且客户端是知道目标的，而目标是不知道客户端是通过VPN访问的。

当我们在外网访问百度的时候，其实会进行一个转发，代理到内网去，这就是所谓的反向代理，即反向代理“代理”的是服务器端，而且这一个过程对于客户端而言是透明的。

### 1、启动 nginx

```bash
docker run -d -p 80:80 --name nginx nginx
```

### 2、proxy_pass 末尾斜杠的四种写法

下面四种情况分别用 `http://<nginx-host>/proxy/test.html` 进行访问。

- 第一种：

  ```nginx
  location /proxy/ {
       proxy_pass http://127.0.0.1:81/;
  }
  # 会被代理到http://127.0.0.1:81/test.html 这个url
  ```

- 第二种(相对于第一种，最后少一个 /)

  ```nginx
  location /proxy/ {
       proxy_pass http://127.0.0.1:81;
  }
  # 会被代理到http://127.0.0.1:81/proxy/test.html 这个url
  ```

- 第三种：

  ```nginx
  location /proxy/ {
       proxy_pass http://127.0.0.1:81/ftlynx/;
  }
  # 会被代理到http://127.0.0.1:81/ftlynx/test.html 这个url。
  ```

- 第四种情况(相对于第三种，最后少一个 / )：

  ```nginx
  location /proxy/ {
       proxy_pass http://127.0.0.1:81/ftlynx;
  }
  # 会被代理到http://127.0.0.1:81/ftlynxtest.html 这个url
  ```

### 3、配置实例 nginx

后端地址为占位符：

```nginx
server {
    listen 80;
    server_name  <server-name>;
#access_log  logs/quancha.access.log  main;
#error_log  logs/quancha.error.log;
#root   html;
#index  index.html index.htm index.php;

## send request back to apache ##
location / {
    proxy_pass  http://<backend-ip>:80;

    #Proxy Settings
    proxy_redirect     off;
    proxy_set_header   Host             $host;
    proxy_set_header   X-Real-IP        $remote_addr;
    proxy_set_header   X-Forwarded-For  $proxy_add_x_forwarded_for;
    proxy_next_upstream error timeout invalid_header http_500 http_502 http_503 http_504;
    proxy_max_temp_file_size 0;
    proxy_connect_timeout      90;
    proxy_send_timeout         90;
    proxy_read_timeout         90;
    proxy_buffer_size          4k;
    proxy_buffers              4 32k;
    proxy_busy_buffers_size    64k;
    proxy_temp_file_write_size 64k;
       }
}
```

```nginx
server
{
    listen 80;
    server_name xxx123.tk;
    location / {
        proxy_redirect off;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_pass http://<backend-a>:3000;
    }
    access_log logs/xxx123.tk_access.log;
}
```

```nginx
server
{
    listen 80;
    server_name xxx456.tk;
    location / {
        proxy_redirect off;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_pass http://<backend-b>:80;
    }
    access_log logs/xxx456.tk_access.log;
}
```

## 二、使用

### 1、常用配置

```nginx
autoindex on;# 显示目录
autoindex_exact_size on;# 显示文件大小
autoindex_localtime on;# 显示文件时间
```

### 2、rewrite

```nginx
location /aa {
    rewrite "^/aa/(.*)$" /$1 break;
    proxy_pass http://127.0.0.1:1027;
    proxy_http_version 1.1;
    proxy_set_header  Host             $host;
    proxy_set_header  X-Real-IP        $remote_addr;
    proxy_set_header X-Forwarded-scheme $scheme;
    proxy_buffering off;
}
```

## 三、在 Kubernetes 中验证 NGINX

Deployment、Service 和本地端口转发共用 [NGINX 最小清单](../docker/k8s_yaml.md)。只看欢迎页时保留默认的 ClusterIP。若要复现原来的双副本 NodePort 实验，在该清单中作以下调整。

| 位置 | 调整 | 验证 |
| --- | --- | --- |
| Deployment 的 `spec.replicas` | 改为 `2` | 两个 Pod 均已就绪，Service 的 EndpointSlice 中可看到后端 |
| Service 的 `spec.type` | 改为 `NodePort` | 在 `kubectl get svc test-service` 中查看分配的端口 |
| 第一个端口的 `nodePort` | 原例为 `30080`，仅在范围允许且未占用时指定 | 从允许访问的测试机检查节点地址和端口 |

原单副本试验把 `nodeName` 写死为 `master`。复现时先核对节点存在且符合调度要求。若要比较两个路径的返回值，用 [网关测试应用](../docker/gateway_demo.md)。

## 四、文件访问

`/etc/nginx/nginx.conf`：

```nginx
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log;
pid /run/nginx.pid;

include /usr/share/nginx/modules/*.conf;

events {
    worker_connections 1024;
}

http {
    log_format  main  '$remote_addr - $remote_user [$time_local] "$request" '
                      '$status $body_bytes_sent "$http_referer" '
                      '"$http_user_agent" "$http_x_forwarded_for"';

    access_log  /var/log/nginx/access.log  main;

    sendfile            on;
    tcp_nopush          on;
    tcp_nodelay         on;
    keepalive_timeout   65;
    types_hash_max_size 4096;

    include             /etc/nginx/mime.types;
    default_type        application/octet-stream;

    include /etc/nginx/conf.d/*.conf;

    server {
        listen       80;
        listen       [::]:80;
        server_name  _;
        root         /usr/share/nginx/html;

        include /etc/nginx/default.d/*.conf;

        error_page 404 /404.html;
        location = /404.html {
        }

        error_page 500 502 503 504 /50x.html;
        location = /50x.html {
        }

        location / {
            autoindex on;
        }

    }
}
```