# CentOS 修改默认启动内核

`uname -r` 显示当前正在运行的内核，`grubby --default-kernel` 显示下次默认项。两者在切换后、重启前可能不同。保留已验证的旧内核并准备控制台访问。

## 1、查看当前内核
```bash
uname -r
```
## 2、显示已经安装的内核
```bash
rpm -qa | grep kernel
```
## 3、安装指定内核
```bash
rpm -ivh http://soft.91yun.org/ISO/Linux/CentOS/kernel/kernel-3.10.0-229.1.2.el7.x86_64.rpm --force
```
## 4、卸载内核
```bash
yum remove kernel-3.10.0-229.1.2.el7.x86_64
```
## 5、启动内核修改

> 使用 grub2-set-default 前确认 /etc/default/grub 中 GRUB_DEFAULT=saved；EFI 机型的 grub.cfg 可能位于 /boot/efi/EFI/centos/grub.cfg。

```bash
# 1.查看启动项
cat /boot/grub2/grub.cfg
cat /boot/grub2/grubenv

# 2.设置默认启动项
grub2-set-default "CentOS Linux (3.10.0-693.17.1.el7.x86_64) 7 (Core)"

# 3.查看默认启动项
grub2-editenv list

# 4.生成配置（备注：在生成grub.cfg之前，最好先备份原始的grub.cfg文件）
grub2-mkconfig -o /boot/grub2/grub.cfg
```
## 6、更新到仓库最新内核
```bash
# 更新全部软件包（含内核）
yum -y update
```
