# Stratos UI 构建与运行

以下为旧版 Stratos UI（SUSE/stratos-ui，Node.js 6 + Go 1.8 时代）的构建记录。优先使用仓库锁文件和构建脚本所要求的工具版本。前端编译成功但无法连接服务时，分别核对后端地址、证书与 Cloud Foundry 目标环境。

## 1、构建环境

```bash
git clone https://github.com/SUSE/stratos-ui.git
```

## 2、安装nodejs

```bash
yum -y install gcc gcc-c++

# nodejs v6.11.4，源码编译；也可用 epel 的 nodejs/npm 包代替
# yum install epel-release && yum install nodejs npm

cd /usr/local/src/
wget http://nodejs.org/dist/v6.11.4/node-v6.11.4.tar.gz
tar -zxvf node-v6.11.4.tar.gz
cd node-v6.11.4
./configure --prefix=/usr/local/src/node-v6.11.4
make
make install
```

> 原记录把 Node.js 直接安装到源码目录内，此处保留该路径；新环境建议改用独立前缀（如 /usr/local/node-v6.11.4）。

在 /etc/profile 中追加环境变量后生效：

```bash
export NODE_HOME=/usr/local/src/node-v6.11.4/
export PATH=$NODE_HOME/bin:$PATH
source /etc/profile

node --version
npm --version
```

## 3、编译安装go

```bash
# glide v0.13.0，go 1.8.4
wget https://storage.googleapis.com/golang/go1.8.4.linux-amd64.tar.gz
tar -C /usr/local -zxvf go1.8.4.linux-amd64.tar.gz

go get github.com/Masterminds/glide
```

在 /etc/profile 中追加：

```bash
export NODE_HOME=/usr/local/src/node-v6.11.4/
export GOPATH=/usr/local/go
export PATH=$NODE_HOME/bin:$GOPATH/bin:$PATH
source /etc/profile
```

> 原记录中 GOPATH 与 GOROOT 同为 /usr/local/go，`go get` 生成的 glide 已落在 /usr/local/go/bin，无需再执行 `cp ./go/bin/glide`（该相对路径与上述 GOPATH 不符，已删）。新环境建议把 GOPATH 设为独立目录（如 $HOME/go）。

## 4、编译stratos-ui（npm run build-backend 需要访问境外网络）

```bash
cd /stratos-ui

npm install -g gulp bower
bower install --allow-root
npm install --only=prod
npm run build
npm run build-backend && npm run build-cf

CERTS_PATH=/stratos-ui/dev-certs ./generate_cert.sh
```

生成配置文件（密钥与口令用占位符，部署时替换）：

```bash
cat > /stratos-ui/config.properties <<'EOF'
DATABASE_PROVIDER=sqlite
HTTP_CONNECTION_TIMEOUT_IN_SECS=10
HTTP_CLIENT_TIMEOUT_IN_SECS=20
CONSOLE_PROXY_TLS_ADDRESS=:443
CF_ADMIN_ROLE=cloud_controller.admin
CF_CLIENT=cf
ALLOWED_ORIGINS=http://nginx
SESSION_STORE_SECRET=<SESSION_SECRET>
ENCRYPTION_KEY=<32字节十六进制加密密钥>
CONSOLE_ADMIN_SCOPE=openid
UAA_ENDPOINT=https://uaa.cf.example.com
CONSOLE_CLIENT=cf
SKIP_SSL_VALIDATION=true
SQLITE_KEEP_DB=true
AUTO_REG_CF_URL=https://api.cf.example.com
EOF

chmod +x portal-proxy
./portal-proxy
```