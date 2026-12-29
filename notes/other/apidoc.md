# apiDoc 接口文档生成

[https://apidocjs.com/](https://apidocjs.com/)

## 1、确认 Node.js 环境

参照[Node.js 与 npm 安装](../nodejs.md)配置运行环境。在生成文档的同一终端执行 `node -v` 和 `npm -v`，记录所用版本。

## 2、安装 apidoc

```bash
npm install apidoc -g
```

## 3、将 npm bin 目录，写入环境变量

```bash
echo -e "export PATH=$(npm prefix -g)/bin:$PATH" >> ~/.bashrc && source ~/.bashrc
```

## 4、在项目目录创建 apidoc.json

```bash
cat apidoc.json
```

```json
{
  "name": "libvirtapi",
  "version": "1.0.0",
  "description": "libvirtapi 接口文档",
  "title": "libvirtapi",
  "url" : "http://YOUR_IP:8778"
}
```

## 5、请求方法后面写上注释

```python
def get(self, scene=None, cluster=None, path=None):
    """
    @api {get} /daovoid_api/{scene}/{cluster}/{resource} 请求资源列表
    @apiName getResource
    @apiGroup get
    @apiSuccess {object} resource
    @apiExample 请求虚拟机详细信息
    GET /daovoid_api/sjyg/cluster1/instance/1a72c328acfe4d5f86d630c1832b085c
    Content-Type: application/json
    @apiSuccessExample 成功响应：虚拟机详细信息
    HTTP/1.1 200 OK
    {
        "inventories": [
            {
                "cluster": "http://CLUSTER_HOST:8080",
                "createDate": "Jan 9, 2020 3:21:11 PM",
                "description": "this is a vm",
                "id": "1a72c328acfe4d5f86d630c1832b085c",
                "name": "aaaa",
                "networks": [
                .... 
                        ],
                    }
                ],
                "scene": "sjyg",
                "snapshots": [],
                "status": "Running",
                "templates": [],
                "type": "usual",
                "volumes": [
                ...
                ],
                ...
            }
        ]
    }
    """
```

## 6、在项目目录执行以下命令，生成文档

```bash
apidoc -i ./ -o apidoc
```
