# 从 /home 调整空间给根目录

先区分文件系统的可用空间和卷组的空闲空间。`df` 中 `/home` 有剩余空间，不代表可以直接分配给根逻辑卷。

## 确认实际布局

```bash
findmnt -T /
findmnt -T /home
df -hT / /home
lsblk -f
sudo vgs
sudo lvs -o vg_name,lv_name,lv_size,lv_path
```

如果两次 `findmnt` 返回同一个挂载点，`/home` 只是根文件系统中的目录。先排查空间占用，不要尝试移除逻辑卷。如果是两个卷，核对它们是否属于同一个卷组。

## 根据 VFree 选择方案

| 场景 | 处理 |
| --- | --- |
| 根卷所在 VG 空间充足 | 从 VG 分配空间，不需要动 `/home`。逻辑卷与文件系统都要扩大 |
| VG 空间不足，可以增加存储 | 优先扩展卷组，再按需增加根卷容量 |
| 只能从独立的 XFS 家目录取空间 | XFS 不支持直接缩小。需要停机窗口、独立备份、恢复演练以及重建计划 |

## 复盘原来的容量分配

旧例中 `centos-root` 从 50 GiB 增加到 170 GiB，增量为 120 GiB。另有 4 GiB swap，重建后的 `centos-home` 约 47 GiB。若把所有空闲空间分配给根卷，就没有空间重建家目录。

1. 变更前记录 `/etc/fstab`、卷路径、UUID 和挂载参数。需要重建时，先在独立介质验证备份可以恢复用户文件、属主、ACL 和扩展属性。停止写入并确认家目录无人使用。
2. 根据现有卷类型制定变更步骤。删除逻辑卷或重新格式化都会丢失原数据。仅卸载不会释放 VG 空间。
3. 根卷扩大后，对已挂载的 XFS 根文件系统使用 `xfs_growfs /` 扩展文件系统。其他文件系统需使用各自的工具。
4. 若重建了家目录，核对新 UUID 与持久挂载配置。确认 `/home` 已挂载到正确的新卷再恢复数据，避免把备份写进根卷。
5. 用 `findmnt --verify` 检查挂载配置，重跑开头的查询并验证普通用户能登录、读写原文件。

参阅[LVM 术语与卷管理](lvm.md)和 [Red Hat 的 XFS 扩容说明](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/managing_file_systems/increasing-the-size-of-an-xfs-file-system_managing-file-systems)。
