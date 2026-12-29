# SSH 登录、保活与排障

连接中断先区分空闲超时与认证失败。用 `ssh -G 主机别名` 检查最终生效的主机、端口和保活选项。主机指纹变化时先通过可信渠道核验。端口转发另见[SSH 转发](ssh_forwading.md)。

## 连接保活

仅某个目标频繁掉线时，先在客户端试验。`ServerAliveInterval` 设置发送探测的间隔，`ServerAliveCountMax` 限制连续无响应次数。

```bash
ssh -o ServerAliveInterval=30 -o ServerAliveCountMax=3 user@example.com
```

持久配置写到 `~/.ssh/config`，用 `Host` 限定目标。服务器端可在 `/etc/ssh/sshd_config` 设置 `ClientAliveInterval 60` 和 `ClientAliveCountMax 3`。变更前保留现有会话，执行 `sshd -t` 验证配置后再重载服务。

端口转发示例见 [本地、远程和动态转发](ssh_forwading.md)。

## 一、免密登录

![ssh](../../imgs/ssh.PNG)

```bash
ssh-keygen
ssh-copy-id root@IP
```

`~/.ssh/config` 示例（主机名为占位符）：

```text
PreferredAuthentications publickey,password
#PreferredAuthentications password
StrictHostKeyChecking no
ServerAliveInterval 15
ServerAliveCountMax 3

Host bosh
    hostname <bosh-host>
    user ubuntu

Host hl
    hostname <hl-host>
    user centos

Host ep
    hostname 192.168.0.57
    user root
    port 50010
```

> 注意：`StrictHostKeyChecking no` 会自动接受未知主机指纹，有中间人风险；OpenSSH 7.6+ 建议改用 `accept-new`，仅首次自动接受。

## 二、使用 pptpd

PPTP 客户端工具由 `pptp-linux` 提供（`pptpd` 是服务端）；`pon`/`poff` 来自 ppp 包。PPTP 加密已被认为不安全，仅限遗留环境，优先改用 SSH 隧道或 WireGuard。

```bash
apt-get install pptp-linux ppp
pptpsetup --create pptpd --server '<PPTP服务器IP>' --username '<用户名>' --password '<密码>' --encrypt --start
# 如果断开了在机器上执行
pon pptpd
```

## 三、sshpass

```bash
yum install -y sshpass
# apt install -y sshpass

sshpass -p '<密码>' ssh -p 1000 root@192.168.11.11
sshpass -p '<密码>' scp -o StrictHostKeyChecking=no -r ../run.sh root@192.168.0.24:/tmp/
```

> 注意：`-p` 会把密码暴露在命令行和进程列表里，脚本中建议改用 `-f 密码文件` 或 `SSHPASS` 环境变量加 `-e`。

## 四、常见问题

1、Write failed: Broken pipe

> 问题现象
>
> 用 ssh 命令连接服务器之后，如果一段时间不操作，再次进入 Terminal 时会有一段时间没有响应，然后就出现错误提示：
>
> Write failed: Broken pipe
>
> 只能重新用 ssh 命令进行连接。

处理方法即开头「连接保活」一节的三种方式：

1. 客户端 `~/.ssh/config` 加 `ServerAliveInterval 60`（客户端每隔 60 秒向服务端发探测，服务端响应从而保持连接）。
2. 服务端 `/etc/ssh/sshd_config` 加 `ClientAliveInterval 60` 与 `ClientAliveCountMax 3`（服务端每隔 60 秒探测客户端，连续 3 次无响应才断开；正常情况下客户端都会响应）。无权限改服务端时，也可改客户端全局 `/etc/ssh/ssh_config`。
3. 仅当前会话：`ssh -o ServerAliveInterval=60 user@sshserver`。

## 五、ssh 权限限制

`cat /etc/security/access.conf`（主机名为占位符）：

```text
#允许所有用户配置atd和cron服务
+ : ALL : atd cron
#允许本地root用户通过ssh访问自己
+ : root : 127.0.0.1 localhost <本机主机名>

+ : root : test01 test02
+ : root : 192.168.0.1 192.168.0.2

# All other users should be denied to get access from all sources.
#-:ALL:ALL
- : root : ALL
```

```bash
systemctl restart sshd
```

`cat /etc/pam.d/sshd`：

```text
#%PAM-1.0
auth       required     pam_sepermit.so
auth       include      password-auth
account    sufficient   pam_listfile.so item=user sense=allow onerr=fail file=/etc/ssh/allowed_users
account required pam_access.so
account    required     pam_nologin.so
account    include      password-auth
password   include      password-auth
auth       substack     password-auth
auth       include      postlogin
# Used with polkit to reauthorize users in remote sessions
-auth      optional     pam_reauthorize.so prepare
account    required     pam_nologin.so
account    include      password-auth
password   include      password-auth
# pam_selinux.so close should be the first session rule
session    required     pam_selinux.so close
session    required     pam_loginuid.so
# pam_selinux.so open should only be followed by sessions to be executed in the user context
session    required     pam_selinux.so open env_params
session    required     pam_namespace.so
session    optional     pam_keyinit.so force revoke
session    include      password-auth
session    include      postlogin
session    required     pam_mkhomedir.so
# Used with polkit to reauthorize users in remote sessions
-session   optional     pam_reauthorize.so prepare
#account required pam_access.so
```

```bash
systemctl restart sshd
```

> 注意：access.conf 依赖 PAM 的 `pam_access.so`（见上面 account 行），且 sshd 需 `UsePAM yes`；规则按先后顺序匹配，`- : root : ALL` 放在最后兜底。
