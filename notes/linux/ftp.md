# FTP 服务与用户权限

本文保留传统 FTP 的局域网配置。普通 FTP 明文传输账号和数据，跨不可信网络优先使用 SFTP。能登录但列目录超时时，核对被动数据端口及 NAT 地址。

## 1、安装 ftp

```bash
apt-get update
apt-get install vsftpd
service vsftpd restart
```

## 2、新建"/home/uftp"目录作为用户主目录

```bash
mkdir /home/uftp
```

## 3、新建用户 uftp 并设置密码

```bash
useradd -d /home/uftp -s /bin/bash uftp
passwd uftp
# 目录由 root 创建，必须改属主，否则登录用户无法写入（553）
chown uftp:uftp /home/uftp
```

## 4、编辑配置文件（/etc/vsftpd.conf）

`/etc/vsftpd.conf`

```text
# 添加：
userlist_deny=NO        # 与 userlist_enable 配合，仅允许名单内的本地用户登录
userlist_enable=YES
userlist_file=/etc/allowed_users   # 记录允许本地登录用户名的文件
seccomp_sandbox=NO

# 修改：
local_enable=YES
write_enable=YES
```

## 5、编辑其他文件

```bash
vim /etc/allowed_users
# 加入：uftp

vim /etc/ftpusers   # 记录不能访问FTP服务器的用户清单
# 删掉 uftp
```

## 6、重启服务

```bash
service vsftpd restart
```

## 7、其他问题

* 用户名：uftp，密码：第 3 步设置的密码，端口 21。

* `553 Could not create file.`

  先核对 `write_enable=YES`、目录属主与权限（见第 3 步）。在启用 SELinux 的 RHEL 系上再检查 FTP 相关布尔值：

  ```bash
  getsebool -a | grep ftp
  # 旧策略的 ftpd_disable_trans 已废弃；现行政策按需开启，例如：
  setsebool -P ftpd_full_access on
  service vsftpd restart
  ```