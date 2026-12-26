# 用 tmpfs 建立临时工作目录

适合可重新生成的中间文件。卸载或重启后内容会消失，内存压力较大时还可能使用交换空间。`size=2G` 设置容量上限。

## 挂载与验证

在 Linux 上选一个新的空目录。以下示例将目录限定给当前用户。

```bash
sudo mkdir -m 700 /mnt/ramdisk
sudo mount -t tmpfs -o "size=2G,mode=0700,uid=$(id -u),gid=$(id -g),nosuid,nodev" tmpfs /mnt/ramdisk
findmnt --mountpoint /mnt/ramdisk
df -h /mnt/ramdisk
```

确认类型为 `tmpfs`，容量上限约 2 GiB。

## 卸载和开机挂载

先把需要保存的文件移出目录，退出该路径，再运行 `sudo umount /mnt/ramdisk`。若提示忙，见 [挂载点占用排查](linux_u.md)。

确需开机挂载时，在 `/etc/fstab` 使用固定的实际 UID、GID，先以 `findmnt --verify` 检查，再单独挂载测试。开机自动创建的是空文件系统。
