# dd 文件复制、磁盘镜像与 I/O 测试

`if` 是输入，`of` 是输出。写入已有设备会覆盖原数据。先用两个普通文件练习，再考虑磁盘镜像。原地读写同一块盘不能修复坏扇区。

## 先做一次可校验的复制

在有 GNU coreutils 的 Linux 上运行。临时目录只包含这次练习的文件，`conv=excl` 防止覆盖已有目标。

```bash
(
  set -eu
  work=$(mktemp -d)
  cd "$work"
  printf '0123456789' > source.bin
  dd if=source.bin of=part.bin bs=2 skip=1 count=3 conv=excl status=none
  printf '234567' | cmp - part.bin
  wc -c < part.bin
  printf '目录 %s\n' "$work"
)
```

跳过 1 个 2 字节块，再读 3 个块。`cmp` 成功时不输出差异，`wc` 应输出 `6`。这是区分“字节数”和“块数”最小的例子。

## 一、参数

> dd：用指定大小的块拷贝一个文件，并在拷贝的同时进行指定的转换

* if=文件名，input file
* of=文件名，output file
* ibs=bytes，一次读入bytes个字节，即指定一个块大小为bytes个字节

* obs=bytes，一次输出bytes个字节，即指定一个块大小为bytes个字节
* bs=bytes，同时设置读入、输出的块大小为bytes个字节
* cbs=bytes，一次转换bytes个字节，即指定转换缓冲区大小
* skip=blocks，从输入文件开头跳过blocks个块后再开始复制
* seek=blocks，从输出文件开头跳过blocks个块后再开始复制
* count=blocks，仅拷贝blocks个块，块大小等于ibs指定的字节数
* conv=conversion，用指定的参数转换文件
  * ascii，转换ebcdic为ascii
  * ebcdic，转换ascii为 ebcdic
  * ibm，转换ascii为alternate ebcdic
  * block，把每一行转换为长度为cbs，不足部分为空格填充
  * unblock，将长度为 cbs 的记录去掉尾部空格，再补上换行符
  * lcase，把大写字符转换为小写字符
  * ucase，把小写字符转换为大写字符
  * swab，交换输入的每对字符
  * noerror，出错时不停止
  * notrunc，不截短输出文件
  * sync，将每个输入块填充到ibs个字节，不足部分用空（NUL）字符补齐

> /dev/null，无底洞，可以向它输入任何数据。是一个空设备，也成为位桶（bit bucket），任何写入它的输出都会被抛弃，如果不想让消息以标准输出显示或写入文件，可以将消息重定向到位桶。

> /dev/zero，是一个输入设备，可以用来初始化文件。该设备无穷尽的提供0。

## 二、示例

### 做镜像前确认方向

```bash
lsblk -o NAME,SIZE,TYPE,FSTYPE,MOUNTPOINT,MODEL,SERIAL
findmnt
df -h .
```

按容量、序列号和挂载点交叉核对。整盘、分区和光盘是不同的输入。镜像要写到另一块有足够空间的磁盘。正在写入的文件系统先停写或制作一致性快照。出现硬件读错时保留错误记录，优先按数据恢复流程处理。

### 从文件演练备份与恢复

在上一步输出的目录中执行。用 `cmp` 比较完整内容，只比较文件大小无法发现内容损坏。

```bash
dd if=source.bin of=backup.img bs=1M conv=excl,fsync
cmp source.bin backup.img
gzip -k backup.img
gzip -t backup.img.gz
gzip -dc backup.img.gz | dd of=restored.img bs=1M conv=excl,fsync
cmp backup.img restored.img
```

旧机器记录中的 MBR 备份只取起始 512 字节，无法覆盖整个 GPT 分区表。要从镜像提取这部分，先确认镜像足够长，运行 `dd if=backup.img of=sector0.bin bs=512 count=1 conv=excl` 并核对输出长度。上面的 10 字节样本仅适合复制练习。

### 如何比较写入速度

在有足够空间的测试目录中用 `dd if=/dev/zero of=io-test.bin bs=1M count=64 conv=excl,fdatasync` 写入 64 MiB。比较块大小时保持总量一致，每次换用新文件名，记录文件系统、负载和测试时间。全零数据在压缩或去重存储上可能得到偏高的结果。

| 选项 | 计时包含的工作 |
| --- | --- |
| 默认写入 | 可能只写到了操作系统缓存 |
| `oflag=direct` | 请求直接 I/O，支持情况和对齐限制取决于文件系统 |
| `oflag=dsync` / `oflag=sync` | 每次写入都同步，后者还包括文件元数据 |
| `conv=fdatasync` / `conv=fsync` | 结束前同步一次，后者还包括文件元数据 |

`conv=sync` 是输入块补齐，和落盘同步含义不同。参考 [dd 选项](https://man7.org/linux/man-pages/man1/dd.1.html)。

### 丢弃输出与扩容

`command >/dev/null` 丢弃标准输出，`command 2>/dev/null` 丢弃标准错误。排障时保留错误信息。交换文件、分区扩容和文件系统检查分别涉及权限、卷大小和挂载状态，先看 [Linux 常用命令](linux.md) 和 [LVM](lvm.md)。
