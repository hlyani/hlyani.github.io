# Linux U 盘与挂载点占用排查

先区分“卸载时忙”和“设备被多路径服务接管”。前者要找出使用文件系统的进程，后者要核对设备身份。

## 找到挂载点和占用者

```bash
lsblk -o NAME,SIZE,TYPE,FSTYPE,MOUNTPOINT,MODEL,SERIAL
findmnt --mountpoint /mnt/usb
fuser -vm /mnt/usb
```

把 `/mnt/usb` 换成实际路径。若 `findmnt` 没有返回匹配项，先纠正路径。查看进程的工作目录、打开的文件以及子挂载点，退出相关终端目录，等待写入完成。正常卸载后，确认该挂载点已从 `findmnt` 输出消失。

## 设备仍被映射

已启用 multipath 的主机上，用 `multipath -ll` 对照 WWID 与设备路径。旧配置中的 `^sd[a-z]` 会匹配大量磁盘，可能连存储业务盘也一起排除。只有在确认该设备应由本机单独管理后才评估精确例外，并先保存原配置和路径状态。
