# Node.js、npm 与前端构建

## 部署

### 安装 Node.js

[下载受支持的 LTS 版本](https://nodejs.org/zh-cn/download)。已安装 nvm 时可以使用 `nvm install --lts`。手动安装以 Linux x64 为例，先核对官方校验和，按实际下载的版本设置 `NODE_VERSION`（不带 v）。同一版本变量用于归档文件和安装路径。

```bash
: "${NODE_VERSION:?请设置下载的 Node.js 版本号}"
dist="node-v${NODE_VERSION}-linux-x64"
tar -xJf "$dist.tar.xz" -C /usr/local/
export PATH="/usr/local/$dist/bin:$PATH"
node --version
npm --version
npm prefix -g
npm root -g
```

### 配置 npm 与 Yarn 镜像

```bash
npm config set registry https://registry.npmmirror.com
npm config get registry
npm install -g cnpm --registry=https://registry.npmmirror.com
cnpm install some-package
```

Yarn Classic 用 `yarn config set registry https://registry.npmmirror.com`。仅临时使用时，在对应的 npm 命令后加 `--registry` 参数。

### 安装 apiDoc

```bash
npm install apidoc -g
echo -e "export PATH=$(npm prefix -g)/bin:$PATH" >> ~/.bashrc && source ~/.bashrc
```

### npm 日常操作

```bash
npm config list
npm config set registry https://registry.npmjs.org
npm config delete registry

nvm install --lts
nvm use --lts

npm cache clean --force
```

```bash
npm init -y              # 初始化项目
npm install              # 安装项目全部依赖
npm install <包名>       # 添加运行依赖
npm install -D <包名>    # 添加开发依赖
npm uninstall <包名>     # 卸载依赖
npm run <脚本名>         # 运行脚本
npm outdated             # 查看过期依赖
npm update               # 更新允许范围内的依赖
npm ci                   # 根据锁文件全新安装
npm list --depth=0        # 查看顶层依赖
npm view <包名>          # 查看包信息
```

## 前端打包工具

```text
Vite、Webpack、Next.js、Nuxt

React → Next.js
Vue   → Nuxt
```

| 对比         | Vite + Vue          | Nuxt          | Next.js        |
| ------------ | ------------------- | ------------- | -------------- |
| 基础框架     | Vue                 | Vue           | React          |
| 定位         | 前端构建工具组合    | Vue 全栈框架  | React 全栈框架 |
| 文件路由     | 需要安装 Vue Router | 内置          | 内置           |
| SSR          | 需要额外框架        | 默认支持      | 默认支持       |
| 后端接口     | 没有                | `server/api/` | Route Handlers |
| 自动导入     | 通常没有            | 内置          | 通常显式导入   |
| 构建工具     | Vite                | 默认 Vite     | 默认 Turbopack |
| 默认构建输出 | `dist/`             | `.output/`    | `.next/`       |
| 静态部署     | 很适合              | 支持          | 支持但功能受限 |

### Vite

> 创建前端项目

```bash
cd /private/tmp
npm create vite@latest frontend-demo -- --template vanilla
# npm create vite@latest frontend-demo -- --template react
cd frontend-demo
npm install
npm run dev
```

> 构建整个项目

```bash
npm run build
```

> 本地预览构建结果，运行 `dist/` 中的构建结果

```bash
npm run preview
```

> 配置nginx

```nginx
server {
    listen 80;
    server_name example.com;

    root /var/www/frontend-demo/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

## 打包与分发

### 生成 npm 压缩包

```bash
npm pack
```

> npm pack --dry-run

```bash
npm install ./test-1.0.0.tgz
```

### package.json 示例

前端构建需要 `index.html`，单文件构建需要 `index.js`。在包含以下 `package.json` 的项目中先执行 `npm install`，再按需运行构建脚本。

```json
{
  "name": "test",
  "version": "1.0.0",
  "description": "",
  "main": "index.js",
  "scripts": {
    "build": "vite build",
    "build:single": "esbuild index.js --bundle --platform=node --outfile=dist/index.js",
    "test": "echo \"Error: no test specified\" && exit 1",
    "start:dist": "node dist/index.js",
    "start": "node index.js"
  },
  "keywords": [],
  "author": "",
  "license": "ISC",
  "type": "commonjs",
  "dependencies": {
    "lodash": "^4.17.21"
  },
  "devDependencies": {
    "esbuild": "^0.28.2",
    "vite": "^7.0.0"
  }
}
```

>     # 前端构建
>     "build": "vite build",
>     # 单个文件编译
>     "build:single": "esbuild index.js --bundle --platform=node --outfile=dist/index.js",
