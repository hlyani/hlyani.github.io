# Samba 文件共享

先用 `testparm -s` 检查生效的共享名和访问规则，再确认 Samba 用户映射到的系统账号能访问实际目录。能看到共享但无法写入时，分别核对共享配置和文件系统权限。

## 1、安装

```bash
yum install -y samba samba-client samba-common
```

## 2、创建目录作为共享文件夹

```bash
mkdir /hl
```

## 3、编辑配置文件（/etc/samba/smb.conf）

`/etc/samba/smb.conf`

```text
[global]
   workgroup = WORKGROUP
   server string = %h server (Samba)
   dns proxy = no
   log file = /var/log/samba/log.%m
   max log size = 1000
   syslog = 0
   panic action = /usr/share/samba/panic-action %d
   server role = standalone server
   passdb backend = tdbsam
   obey pam restrictions = yes
   unix password sync = yes
   passwd program = /usr/bin/passwd %u
   passwd chat = *Enter\snew\s*\spassword:* %n\n *Retype\snew\s*\spassword:* %n\n *password\supdated\ssuccessfully* .
   pam password change = yes
   map to guest = bad user
   usershare allow guests = yes

[hl]
comment = hl
path = /hl
browseable = yes
writable = yes
create mode = 0777
directory mode = 0777
guest ok = yes
locking = no
```

> 注意：`guest ok = yes` 加 `writable = yes` 允许匿名写入，仅适合可信局域网；对外环境应改为账号认证（`smbpasswd -a 用户名`）并收紧目录权限。示例中的 `server string`、`panic action` 来自 Ubuntu 默认配置，在 RHEL 系上可按发行版调整。

## 4、重启服务

```bash
systemctl restart smb
```