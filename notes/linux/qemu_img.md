# qemu-img 磁盘镜像转换

转换前对停机镜像执行 `qemu-img info --backing-chain 镜像路径`，记录格式、虚拟容量和全部后端文件。保留源镜像，转换到新文件后核对虚拟容量并试启动副本。本篇聚焦 qemu-img 命令本身；OpenStack 场景的镜像制作与属性配置见 [OpenStack 镜像制作与属性配置](../openstack/make_openstack_image.md)，跨平台导出迁移见 [迁移虚拟机到其他平台](../openstack/migrate_to_other_platform.md)。

## 一、常用命令

> 支持磁盘格式：blkdebug、blklogwrites、blkverify、bochs、cloop、compress、copy-on-read、dmg、file、host_cdrom、host_device、luks、nbd、null-aio、null-co、nvme、qcow、qcow2、qed、quorum、raw、replication、throttle、vdi、vhdx、vmdk、vpc、vvfat

> '-p' show progress of command

### 1、create

> qemu-img 创建的镜像是一个稀疏文件，也就是说刚创建出来的文件并没有10G，它会随着数据的增多慢慢增加，直到10G
>
> copy-on-write

```bash
qemu-img create -f raw /home/image/source.raw 10G
```

文件名在前、大小在后；`-o` 用于格式选项（如 `-o size=10G` 也可指定大小），不能把文件名传给 `-o`。

### 2、convert

> qemu-img convert -f 源类型 -O 目标类型 源映像 输出映像
>
> - -f: 指定原镜像的格式，会自动检查可以省略
> - -O: 指定目标镜像格式

```bash
qemu-img convert -f raw -O vdi source.raw out.vdi
```

### 3、check

> 对磁盘镜像文件进行一致性检查，查找镜像文件中的错误。旧版仅支持 qcow2、qed、vdi；当前版本支持 qcow2、qed、parallels、vhdx、vmdk、vdi。

```bash
qemu-img check -f qcow2 test.qcow2
```

### 4、info

```bash
qemu-img info test.qcow2
```

### 5、snapshot

> snapshot [-l | -a snapshot | -c snapshot | -d snapshot] filename
>
> “-l” 选项是查询并列出镜像文件中的所有快照
>
> “-a snapshot”是让镜像文件使用某个快照
>
> “-c snapshot”是创建一个快照
>
> “-d”是删除一个快照。
>
> *ps: raw不支持快照，只有qcow2支持快照

```bash
qemu-img snapshot -c snap1 ubuntu20.10.qcow2
qemu-img snapshot -a snap1 ubuntu20.10.qcow2
qemu-img snapshot -l ubuntu20.10.qcow2
qemu-img snapshot -d snap1 ubuntu20.10.qcow2
```

### 6、resize

> “+”和“-”分别表示增加和减少镜像文件的大小
>
> size支持K、M、G、T等单位
>
> 缩小镜像的大小之前，需要在客户机中先缩小文件系统和分区，否则会数据丢失
>
> 旧版 QEMU 的 qcow2 不支持缩小；当前版本支持，但缩小必须显式加 `--shrink` 确认接受截断丢数据

```bash
qemu-img resize test.raw +2G
qemu-img resize --shrink test.raw -1G
```

扩大后在客户机内同步扩展分区（示例为 /dev/vdb 的第 3 个分区）：

```text
parted /dev/vdb
(parted) resizepart 3
End?  [42.9GB]? 60GB
```

同步文件系统（接上例 /dev/vdb3）：

```bash
# XFS：参数是挂载点，不是设备
xfs_growfs /data

# ext4：参数是设备
resize2fs /dev/vdb3
```

来源：[qemu-img 官方文档](https://www.qemu.org/docs/master/tools/qemu-img.html)