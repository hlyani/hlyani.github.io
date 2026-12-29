# SVN 仓库与客户端配置

## 一、ubuntu安装和配置svn

### 1. 安装svn

```bash
apt-get install subversion
```

### 2. 建立svn仓库

```bash
# 建立 svn 目录（使用隐藏目录）
mkdir /home/.svn
cd /home/.svn

# 创建仓库 astar，执行完毕后目录中有 svnadmin 创建的目录和文件
mkdir astar
svnadmin create /home/.svn/astar

# 创建仓库 test
mkdir test
svnadmin create /home/.svn/test
```

### 3. 配置和管理svn

每个仓库的配置文件在 `$repos/conf/` 下。编辑 svnserve.conf，配置项在 [general] 下：

- anon-access：匿名用户的权限，可以为 read、write 和 none，默认值 read。不允许匿名用户访问：`anon-access = none`。
- auth-access：认证用户的权限，可以为 read、write 和 none，默认值 write。
- password-db：密码数据库的路径，去掉前边的 #。
- authz-db：认证规则库的路径，去掉前边的 #。

注意：这些配置项的行都要顶格，否则会报错。修改配置后需要重启 svn 才能生效。

passwd 文件是每个用户的密码文件，格式为“用户名=密码”，采用明文存储，如 `allen=<密码>`。

authz 文件：

- [groups] section：为了便于管理，可以将一些用户放到一个组里，比如 `owner=allen,ellen`。
- groups 下边的 sections 表示对一个目录的认证规则，比如对根目录的认证规则的 section 为 [/]。设置单用户的认证规则时一个用户一行：

```text
[/]
allen=rw    # allen 对根目录的权限为 rw
ellen=r     # ellen 对根目录的权限为 r
```

如果使用 group，需要在 group 名字前加 @：

```text
@owner=rw   # group owner 中的用户均为 rw，等价于上边的两句话
```

启动时如果从 /home/.svn/astar 启动，/ 就是 astar 目录，用如上方式以 astar 目录为根设置权限。如果从 /home/.svn/ 启动，每个仓库根还是自己的起始目录，可以采用如上方式设置 astar 的权限，也可以采用如下方式：

```text
[astar:/]
@owner=rw

[test:/]
@harry_and_sally=rw
```

简言之，每个仓库的根目录 (/) 就是自己的起始目录；[repos:/] 这种方式只适用于多仓库的情况；[/] 适合于单仓库的方式。不能跨越仓库设置权限。

### 4. 启动和停止svn

从 astar 目录启动，根目录 (/) 是 astar，authz 中规则的配置使用 section [/]：

```bash
svnserve -d -r /home/.svn/astar
# 访问方式：svn://SVN_HOST/
```

从 .svn 目录启动，根目录 (/) 是 .svn，authz 中对 astar 的配置使用 section [astar:/]，对 test 的配置使用 section [test:/]：

```bash
svnserve --listen-port 9999 -d -r /home/.svn
# 访问方式：svn://SVN_HOST:9999/astar 与 svn://SVN_HOST:9999/test
```

如果需要 svn 自启动，把命令加入 /etc/rc.local 中。

```bash
# 检查 svn 服务器是否已经启动（svn 默认使用 3690 端口）
netstat -an | grep 3690

# 停止
killall svnserve
```

### 5. 创建项目

```bash
svnadmin create /var/opt/svn/TEST
# 访问地址：svn://SVN_HOST:3690/TEST
```

```bash
vim conf/authz
```

```text
[groups]
owner = svnuser

[/]
svnuser=rw
@owner=rw

[TEST:/]
svnuser=rw
@owner=rw
```

```bash
vim conf/passwd
```

```text
[users]
svnuser = <PASSWORD>
```

```bash
vim conf/svnserve.conf
```

```text
anon-access = read
auth-access = write
password-db = passwd
authz-db = authz
realm = /var/opt/svn/TEST
```

### 6. svn client 连接

先读取仓库根目录，再检出到一个不存在的本地目录。以下 URL 假设 `svnserve` 将 `/var/opt/svn` 作为服务根目录。

```bash
svn list svn://SVN_HOST:3690/TEST
svn checkout svn://SVN_HOST:3690/TEST TEST-working
svn info TEST-working
```

空仓库的 `svn list` 可以没有输出。以命令退出状态和 `svn info` 中的仓库地址、版本号为准。