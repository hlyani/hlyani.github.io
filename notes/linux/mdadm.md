# mdadm 软件 RAID 管理

## 先分清数据阵列和引导分区

RAID 1 镜像可以为数据提供冗余，但两块盘是否都能独立引导还取决于 EFI 系统分区、引导文件和固件启动项。不要将已有系统盘作为新建阵列的空盘。

```bash
cat /proc/mdstat
lsblk -o NAME,TYPE,SIZE,FSTYPE,MOUNTPOINT,UUID
sudo mdadm --detail --scan
```

- 从 `/proc/mdstat` 确认实际阵列名，再用 `mdadm --detail /dev/md0` 检查示例阵列的活动设备数量和同步进度。
- 在 UEFI 系统中，用 `findmnt /boot/efi` 和 `efibootmgr -v` 对照启动项对应的磁盘。先验证恢复介质和独立备份，再安排维护窗口测试冗余启动。
- 生成持久配置时，把扫描结果和现有配置比较。避免将重复的 `ARRAY` 行追加到配置文件，发行版之间的配置路径也不同。

下文的创建、移除和故障标记操作针对可丢弃的实验设备。已挂载或持有数据的磁盘不要用作练习。

## mdadm 命令模式详解

### 一、创建模式

选项：-C

专用选项：

* -l 级别
* -n 设备个数
* -a {yes|no} 自动为其创建设备文件
* -c 指定数据块大小（chunk）
* -x 指定空闲盘（热备磁盘）个数，空闲盘（热备磁盘）能在工作盘损坏后自动顶替

注意：创建阵列时，阵列所需磁盘数为-n参数和-x参数的个数和。

1、创建raid0：

```bash
mdadm -C /dev/md0 -a yes -l 0 -n 2 /dev/sdb{1,2}
# 注意：用于创建raid的磁盘分区类型需为fd
mkfs.ext4 /dev/md0
```

> 格式化时可以用 -E 的 stride 参数指定条带是块大小的多少倍，在一定程度上提高软RAID性能。如块默认大小为4k，条带大小按64k计算，则stride为16，避免了RAID每次存取数据时都去计算条带大小：
>
> `mkfs.ext4 -E stride=16 -b 4096 /dev/md0`
>
> 其中stride=chunk/block，为2的n次方。示例按 chunk 64K 计算；实际默认 chunk 以 `mdadm --detail` 为准（常见为 512K），需按实际值换算。

2、创建raid1：

```bash
mdadm -C /dev/md1 -a yes -n 2 -l 1 /dev/sdb{5,6}
mkfs.ext4 /dev/md1
```

> 默认元数据 1.2 位于成员分区头部，直接把该阵列当引导分区可能受限；引导相关见开头说明。

3、创建raid5：

由于没有磁盘空间，我将原来做raid1的测试磁盘全部删除后重新建立四个分区用于raid5测试，分别为sdb5-8。

```bash
mdadm -C /dev/md2 -a yes -l 5 -n 3 /dev/sdb{5,6,7}
mkfs.ext4 /dev/md2
# 增加热备磁盘：
mdadm /dev/md2 -a /dev/sdb8
```

4、查看md状态：

```bash
# 查看RAID阵列的详细信息：-D = --detail
mdadm -D /dev/md0
# 查看raid状态
cat /proc/mdstat
```

> 注意：在创建raid前，应该先查看磁盘是否被识别，如果内核还未识别，创建Raid时会报错：
>
> ```bash
> cat /proc/partitions
> # 如果没有被识别，可以执行命令：
> kpartx -a /dev/sdb
> # 或者
> partprobe /dev/sdb
> ```

### 二、管理模式

选项：-a(--add)，-r(--remove)，-f(--fail)

```bash
# 1、模拟损坏：
mdadm /dev/md1 -f /dev/sdb5
# 2、移除损坏的磁盘：
mdadm /dev/md1 -r /dev/sdb5
# 3、添加新的硬盘到已有阵列：
mdadm /dev/md1 -a /dev/sdb7
# 4、停止阵列：-S = --stop
mdadm -S /dev/md1
```

注意：

1. 新增加的硬盘需要与原硬盘大小一致。
2. 如果原有阵列缺少工作磁盘（如raid1只有一块在工作，raid5只有2块在工作），这时新增加的磁盘直接变为工作磁盘；如果原有阵列工作正常，则新增加的磁盘为热备磁盘。

### 三、监控模式

选项：-F

不常用，不做详细说明。

### 四、增长模式，用于增加磁盘，为阵列扩容

选项：-G

示例，将上述raid5的热备磁盘增加到阵列工作磁盘中：

```text
[root@localhost ~]# mdadm -G /dev/md2 -n 4
```

注意：-n 4 表示使用四块工作磁盘。再次使用-D选项查看阵列详细信息：

```bash
mdadm -D /dev/md2
```

### 五、装配模式，软RAID是基于系统的，当原系统损坏了，需要重新装配RAID

选项：-A

示例：将上述已经停止的阵列重新装配：

```bash
mdadm -A /dev/md1 /dev/sdb5 /dev/sdb6
```

实现自动装配：mdadm运行时会自动检查/etc/mdadm.conf文件并尝试自动装配，因此第一次配置raid后可以将信息导入到/etc/mdadm.conf中（Debian 系路径为 /etc/mdadm/mdadm.conf）。注意 `>` 会覆盖原文件，已有配置时先比较再追加：

```text
[root@localhost ~]# mdadm -Ds >/etc/mdadm.conf
```

## RAID 理论与常用参数

RAID --- 磁盘阵列,简言之,用来提高硬盘的利用率和速度

RAID种类(理论):

* RAID 0 : 读写性能(最少两块硬盘) --- 硬盘使用量是所有硬盘大小之和,性能是所有硬盘之和
* RAID 1 : 读写性能,冗余性(最少两块硬盘) --- 容量为最小成员盘容量（两盘等容量时即 n/2）; 读性能接近RAID0,写性能较raid 0 弱一些;有冗余能力
* RAID 5 : 读写性能,冗余性(至少3块硬盘) --- 空间利用率:1-1/n .读性能接近RAID0 ,写性能较RAID0弱一些 . 冗余能力:可接受一块硬盘的损坏;
* RAID 6 : 读写性能,冗余性(至少4块硬盘) --- 空间利用率:1 - 2/n .写性能较RAID5更弱 . 冗余能力:可接受2块硬盘损坏;

mdadm 常用参数解释（选项高亮的是很常用的）：

* -f : fail , 将一个磁盘设置为故障状态
* -l : LEVEL , 设置磁盘阵列的级别
* -r : 移除故障设备
* -a : 添加新设备进入磁盘阵列
* -S : 停止一个磁盘阵列
* -v : --verbose：显示细节
* -D, --detail： 打印一个或多个md device 的详细信息
* -x : --spare-devices 指定一个备份磁盘,也就是指定初始阵列的冗余device 数目即spare device数目；
* -n : 指定磁盘的个数
* -A : --assemble：加入一个以前定义的阵列
* -B : --build：创建一个没有超级块的阵列(Build a legacy array without superblocks.)
* -C : --create：创建一个新的阵列
* -F : --follow, --monitor：选择监控(Monitor)模式
* -G : --grow：改变激活阵列的大小或形态
* -I : --incremental：添加一个单独的设备到合适的阵列，并可能启动阵列
* --auto-detect：请求内核启动任何自动检测到的阵列
* -h : --help：帮助信息，用在以上选项后，则显示该选项信息
* --help-options：显示更详细的帮助
* -V : --version：打印mdadm的版本信息
* -b : --brief：较少的细节。用于 --detail 和 --examine 选项
* -Q : --query：查看一个device，判断它为一个 md device 或是一个 md 阵列的一部分
* -E : --examine：打印 device 上的 md superblock 的内容
* -c : 创建/增长模式下为 --chunk（数据块大小）；监控/杂项模式下为 --config=（指定配置文件，缺省为 /etc/mdadm.conf）
* -s : --scan：扫描配置文件或 /proc/mdstat以搜寻丢失的信息。配置文件/etc/mdadm.conf

使用mdadm 创建RAID (级别只是修改个数字,其他参数基本一样..)