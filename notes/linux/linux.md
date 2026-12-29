# Linux 常用命令与系统配置

## 网络地址、主机记录与证书

```bash
ip addr add 192.168.1.100/24 dev eth0
ip addr del 192.168.1.100/24 dev eth0
```

```bash
ssh-keygen -R 192.168.1.100
```

```bash
echo "root:<新密码>" | chpasswd
```

```bash
kubectl completion bash
```

证书有效期和远端证书的查询命令见[查看证书是否过期](#查看证书是否过期)。

```bash
pgrep -a python
ps -efww|grep python
```

```bash
ss -tunl
netstat -ntlp
```

```bash
base64 -d ./ca.base64 > ./ca.crt
cat ./token|tr -d '\n' > token1
```

## 操作技巧

```text
# 清空文件
> access.log

# 生成大文件
dd if=/dev/zero of=file.img bs=1M count=1024

# 安全擦除硬盘
dd if=/dev/urandom of=/dev/sda

# 快速制作系统盘，/dev/sdb U盘
dd if=ubuntu-server-amd64.iso of=/dev/sdb

# 查看某个进程运行时间
ps -p 10167 -o etimes,etime
# 获取进程内存信息
ps -p 10167 -o rss

# 时间戳快速转换
date -d@1234567890 +"%Y-%m-%d %H:%M:%S"
# 查看当前时间戳
date +%s

# 删除乱码文件
$ ls  -i
138957 a.txt  138959 T.txt  132395 ڹۿ۾.txt

$ find . -inum 132395 -exec rm {} \;

# 获取公网IP
curl ip.sb
curl ifconfig.me

# 批量下载网页资源
wget -r -nd -np --accept=pdf http://fast.dpdk.org/doc/pdf-guides/
wget -r -np -nH -R index.html http://url/including/files/you/want/to/download/
	-r 遍历所有子目录
	-np 不到上一层子目录去
	-nH 不要将文件保存到主机名目录
	-R index.html 不下载index.html文件

# 开机启动
1.
/etc/rc.local
chmod +x /etc/rc.local

2.
# Crontab 可以使用 @reboot 来执行主机启动之后的命令。
crontab -e
@reboot /root/script/restart.sh

3.
vim /lib/systemd/system/restart.service
[Unit]
Description=restart
After=default.target

[Service]
ExecStart=/root/script/restart.sh

[Install]
WantedBy=default.target
```

## 命令

### pigz

#### 1、安装

```bash
apt-get -y install pigz
```

#### 2、压缩

```bash
tar cvf - 目录名 | pigz -9 -p 24 > file.tgz
#pigz：用法-9是压缩比率比较大，-p是指定cpu的核数。
tar cvf - /opt/hadoop-2.7.3 | pigz -9 -p 4 > hadoop-2.7.3.tgz
```

#### 3、解压

```bash
pigz -d file.tgz
tar -xf file.tar
# 也可以直接用 tar 解 gzip 归档：tar -xzf file.tgz
```

### sed

#### 1、ip地址匹配替换

```bash
sed -i "s/presenter_server_ip=[0-9.]*/presenter_server_ip=${presenter_connect_ip}/g" ${cur_path}/presenterserver/${app_name}/config/config.conf
```

#### 2、多段替换

```bash
sed -i -e "s#apk -U#sed -i 's+https://dl-cdn.alpinelinux.org+${NGINX}/alpine+g' /etc/apk/repositories \&\& apk -U#g" \
    -e "s#https://github.com/aquasecurity/trivy/releases/download#${NGINX}/kymoc_build/trivy#g" Dockerfile.dapper
```

#### 3、匹配行前插入

```bash
sed -i '/# Usage:/i\cp -rf kymoc /usr/local/bin/kymoc' test
```

#### 4、匹配行后追加

```bash
sed -i '/# Usage:/a\INSTALL_KYMOC_SKIP_DOWNLOAD=true' test
```

#### 5、最后一行后添加

```bash
sed '$ahello' 1.txt
```

#### 6、最后一行前插入

```bash
sed '$ihello' 1.txt
```

#### 7、删除文中行

```bash
sed '4d' 1.txt    #删除第四行
```

#### 8、删除匹配行

```bash
sed '/123/d' 1.txt   #删除匹配123的行
```

#### 9、删除空行

```bash
sed '/^$/d' 1.txt    #删除空行
```

#### 10、获取磁盘大小

```bash
lsblk -ndb -o SIZE /dev/sda
blockdev --getsize64 /dev/sda
```

#### 11、shell 编译成二进制

```bash
apt install -y shc gcc
shc -f a.sh
gcc -static a.sh.x.c
```

#### 12、sshpass

```bash
apk add openssh sshpass
sshpass -p '<密码>' ssh -l root 192.0.2.33 "cat /etc/hosts"
```

#### 13、gcc 打包静态库，去除静态库中符号、调试和debug信息

```bash
gcc hello.c -o hello -static
strip hello
```

#### 14、每三小时执行一次定时任务

```text
crontab -l
crontab -e
0 */3 * * * docker restart samba
```

### dd 命令

整盘备份、镜像校验、块大小和同步写入的区别见 [dd 文件复制与磁盘镜像](dd.md)。要给根分区扩容，先用 `findmnt /` 确认文件系统和逻辑卷，再看 [LVM 扩容](lvm.md)。文件系统损坏时先保留副本，勿向故障盘写入。

### 别名

```bash
alias aming='pwd'
unalias aming
```

### ";","&&","||"

```text
使用 ”;” 时，不管command1是否执行成功都会执行command2；

使用 “&&” 时，只有command1执行成功后，command2才会执行，否则command2不执行；

使用 “||” 时，command1执行成功后command2 不执行，否则去执行command2，总之command1和command2总有一条命令会执行。
```

### /proc

> /proc 文件系统是一个伪的文件系统，就是说它是一个实际上不存在的目录，因而这是一
> 个非常特殊的目录。它并不存在于某个磁盘上，而是由核心在内存中产生。这个目录用于提
> 供关于系统的信息。下面说明一些最重要的文件和目录(/proc 文件系统在proc man页中有更详
> 细的说明)。

1. **/proc/x**

   关于进程x的信息目录，这一x是这一进程的标识号。每个进程在/proc 下有一个名为自
   己进程号的目录。

2. **/proc/cpuinfo**

   存放处理器( c p u )的信息，如c p u的类型、制造商、型号和性能等。

3. **/proc/devices**

   当前运行的核心配置的设备驱动的列表。

4. **/proc/dma**

   显示当前使用的d m a通道。

5. **/proc/filesystems**

   核心配置的文件系统信息。

6. **/proc/interrupts**

   显示被占用的中断信息和占用者的信息，以及被占用的数量。

7. **/proc/ioports**

   当前使用的i / o端口。

8. **/proc/kcore**

   系统物理内存映像。与物理内存大小完全一样，然而实际上没有占用这么多内存；它仅仅是在程序访问它时才被创建。(注意：除非你把它拷贝到什么地方，否则/proc 下没有任何东西占用任何磁盘空间。)

9. **/proc/kmsg**

   核心输出的消息。也会被送到s y s l o g。

10. **/proc/ksyms**

    核心符号表（旧内核接口，2.6 起由 /proc/kallsyms 取代）。

11. **/proc/loadavg**

    系统“平均负载”，前 3 个数值分别是 1、5、15 分钟的平均负载。

12. **/proc/meminfo**

    各种存储器使用信息，包括物理内存和交换分区( s w a p )。

13. **/proc/modules**

    存放当前加载了哪些核心模块信息。

14. **/proc/net**

    网络协议状态信息。

15. **/proc/self**

    存放到查看/proc 的程序的进程目录的符号连接。当2个进程查看/proc 时，这将会是不同的连接。这主要便于程序得到它自己的进程目录。

16. **/proc/stat**

    系统的不同状态，例如，系统启动后页面发生错误的次数。

17. **/proc/uptime**

    系统启动的时间长度。

18. **/proc/version**

    核心版本

### grep

* -E ：开启扩展（Extend）的正则表达式。

* -i ：忽略大小写（ignore case）。

* -v ：反过来（invert），只打印没有匹配的，而匹配的反而不打印。

* -n ：显示行号

* -w ：被匹配的文本只能是单词，而不能是单词中的某一部分，如文本中有liker，而我搜寻的只是like，就可以使用-w选项来避免匹配liker

* -c ：显示总共有多少行被匹配到了，而不是显示被匹配到的内容，注意如果同时使用-cv选项是显示有多少行没有被匹配到。

* -o ：只显示被模式匹配到的字符串。

* --color :将匹配到的内容以颜色高亮显示。

* -A  n：显示匹配到的字符串所在的行及其后n行，after

* -B  n：显示匹配到的字符串所在的行及其前n行，before

* -C  n：显示匹配到的字符串所在的行及其前后各n行，context

#### 1、-A 显示匹配到的字符串所在的行及其后n行，after

```bash
grep -A 2 "core id" /proc/cpuinfo
```

#### 2、-B 显示匹配到的字符串所在的行及其前n行，before

```bash
grep -B 2 "core id" /proc/cpuinfo
```

#### 3、-C 显示匹配到的字符串所在的行及其前后n行，context

```bash
grep -C 2 "core id" /proc/cpuinfo
```

#### 4、匹配多个模式

```bash
grep -E 'word1|word2|word3' file.txt
grep -E '^root|bash$' /etc/passwd
```

### tar 分卷压缩

在空的输出目录中操作，避免把上次遗留的分卷拼进新包。下例把 `logs/` 压缩后拆成 1 MiB 的分卷。先列出归档内容，确认分卷齐全、路径符合预期，再解到新目录。

```bash
tar -cjf - logs/ | split -b 1M - logs.tar.bz2.
cat logs.tar.bz2.* | tar -tjf -
mkdir restored-logs
cat logs.tar.bz2.* | tar -xjf - -C restored-logs
```

文件也能这样处理。以下两种分卷分别使用 500 字节和 100 MiB。还原 gzip 归档用 `tar -tzf -` 检查、`tar -xzf -` 解包。

```bash
tar -czf - test.pdf | split -b 500 - test.tar.gz.
tar -czf - yolov3.om | split -b 100M - yolov3.om_
```

### 修改用户名、密码

推荐用专用命令修改，避免手改 `/etc/passwd`、`/etc/shadow` 出错：

```bash
hostnamectl set-hostname 新主机名
usermod -l 新用户名 旧用户名
passwd 新用户名
```

手动方式（需同步修改相关文件）：

```text
vim /etc/hostname
vim /etc/hosts

vim /etc/passwd
vim /etc/shadow

passwd {your_name}
```

### linux快捷键

```text
ctrl + a  光标跳到行首
ctrl + e  光标跳到行尾
ctrl + b  光标左移一个字母
ctrl + f  光标右移一个字母
ctrl + u  清除光标前内容
ctrl + k  清除光标后内容
ctrl + w  清除光标前一个单词
ctrl + y  恢复上次删除
ctrl + x  光标移到行首，再按下移动到原处
ctrl + h  同backspace
ctrl + d  删除光标所在字母
esc + f   往右跳一个单词
esc + b   往左跳一个单词
```

### 网络吞吐量测试

#### 1、安装

```bash
yum -y install iperf3
```

#### 2、Server执行(192.0.2.2)

> 每10秒打印一次输出结果
>
> -J 以Json格式输出测试结果
>
> -P 指定同时连接测试的数量，默认一条连接
>
> -u 使用UDP
>
> --sctp 使用SCTP
>
> 缺省iperf3使用上传模式：Client负责发送数据，Server负责接收；如果需要测试下载速度，则在Client侧使用-R参数即可
>
> 测试时长由 Client 侧 `-t` 控制（如 `-t 3600` 持续 1 小时），Server 侧 `-t` 不生效

```bash
iperf3 -s -p 5201 -i 10
```

#### 3、Client执行

```bash
iperf3 -c 192.0.2.2 -p 5201 -t 3600
```

### Python 环境切换

在项目目录中运行 `python3 -m venv .venv`，通过 `.venv/bin/python -V` 核对版本。需要切换不同解释器时也可使用[Conda 环境](conda.md)。保留系统工具依赖的 Python 路径。

### 永久修改 DNS

```bash
vim /etc/systemd/resolved.conf
```

```ini
[Resolve]
DNS=119.29.29.29
```

```bash
systemctl restart systemd-resolved
```

### 内核模块自动加载

```bash
echo "test" > /etc/modules-load.d/test.conf
cp test.ko /lib/modules/4.19.37-rt19/kernel/
# 更新模块依赖关系
depmod -a 4.19.37-rt19
```

### 缺少stdio.h头文件

```bash
apt install -y build-essential
```

### C 多线程调试

> -g gdb 调试

```bash
gcc server.c -g -o server -lpthread
gdb ./server
```

### 获取当前时间

```bash
date '+%Y%m%d%H%M%S'
```

### tmux

```text
tmux ls
tmux attach -t 0

# 后台
Ctrl+b d
# 选择会话
Ctrl+b s
# 水平拆分
tmux split-window
Ctrl+b "
# 垂直拆分
tmux split-window -h
Ctrl+b %
#切换窗口
Ctrl+b 上下左右
# 关闭窗口
Ctrl+b x
# 全屏
Ctrl+b z
```

### shell set

```bash
set -o errexit   # 等价 set -e
```

>  脚本在遇到任何非零退出状态的命令时立即退出。有助于快速检测到错误，并且能够避免严重的错误导致脚本继续执行下去。

```bash
set -o nounset   # 等价 set -u
```

> 脚本在使用未设置的变量时立即退出。

```bash
set -o pipefail
```

> 管道中任一命令失败（非零退出）时，整个管道返回非零退出状态；默认只取最后一个命令的退出状态。

```bash
set -o noglob
```

> 禁用通配符的展开。

### 卸载硬盘

遇到 `target is busy`，先检查 [U 盘与挂载点占用](linux_u.md)。例子中的 `/mnt/data` 需要替换为实际挂载点。退出占用目录并正常停止写入后执行 `umount /mnt/data`，用 `findmnt --mountpoint /mnt/data` 复查。

### 指定目录压缩，并删除源文件

```bash
tar --remove-files -zcf dist/aaa-${arch}.tar.gz -C bbb/ .
```

### curl

```bash
curl -LO https://example.com/file.tar --progress-bar
```

### bzip2

```bash
docker save -o aaa_v1.0.0_image_arm64.tar aaa:v1.0.0
bzip2 -z aaa_v1.0.0_image_arm64.tar

ls aaa_v1.0.0_image_arm64.tar.bz2|xargs bzip2 -cd|docker load
```

### 获取窗口大小

```bash
stty size
```

### jq

```bash
wget https://github.com/jqlang/jq/releases/download/jq-1.7.1/jq-linux-amd64
```

```bash
chmod +x jq-linux-amd64
mv jq-linux-amd64 /usr/bin/jq
```

```bash
# 仅格式化 JSON 时，也可以用 Python
python3 -m json.tool data.json
```

### 查看端口

```bash
ss -tuln
```

```bash
iptables -t nat -L -n -v
```

```bash
netstat -tuln
```

### 查看证书是否过期

```bash
openssl x509 -in /etc/nginx/ssl/server.crt -noout -dates
```

> `notBefore` 表示证书的生效时间。
>
> `notAfter` 表示证书的过期时间。

```bash
openssl s_client -connect your-domain.com:443 -servername your-domain.com </dev/null 2>/dev/null | openssl x509 -noout -dates
```

### 进程 ID 及其启动命令

```bash
pgrep -a python
```

> `-a` 参数会显示完整的命令行。

```bash
ps -efww
```

> 列出所有系统进程及其详细信息。
>
> `-e`：显示所有进程。
>
> `-f`：以完整格式显示。
>
> `-w`：宽格式显示，确保显示完整的命令行。

```text
UID         PID   PPID  C STIME TTY          TIME CMD
root          1      0  0 08:00 ?        00:00:01 /sbin/init
user      12345      1  0 08:01 ?        00:00:05 python3 my_script.py --arg1 value1
user      67890  12345  1 08:02 ?        00:00:10 python3 another_script.py
```

> `UID`：用户 ID，显示进程的拥有者。
>
> `PID`：进程 ID。
>
> `PPID`：父进程 ID。
>
> `C`：CPU 使用率。
>
> `STIME`：进程启动时间。
>
> `TTY`：终端信息（`?` 表示非交互式）。
>
> `TIME`：CPU 使用时间。
>
> `CMD`：启动命令及其参数。

```bash
htop
```

> 在界面中按 `F4`，然后输入 `python`，即可筛选出与 Python 相关的进程

```bash
top -c
```

> 输入 `o` 然后输入 `COMMAND=python`，可以筛选与 Python 相关的进程。

### sublime 替换重复行

```text
Ctrl+H

^(.+)$[\r\n](^\1$[\r\n]{0, 1})+

\1\n
```

### 清理内存缓存

```bash
sync
echo 3 > /proc/sys/vm/drop_caches
```

- echo 3

  意味着向这个文件写入数字3，这将会执行以下三种缓存清理操作：

  - 页面缓存（pagecache）清理：这包括用于文件内容的缓存。
  - dentries和inodes清理：dentries是目录项缓存，用于加快文件路径名的解析；inodes是文件系统用来存储文件和目录元数据的结构体。
  - slab对象（如目录项缓存和inode缓存）回收：slab分配器是Linux内核中用于管理内存的一种机制，用于缓存经常分配和释放的对象。

### nohup

```bash
local cmd="docker exec -t kubeasz ezctl add-node ${CLUSTER} ${ip}"
local log="/tmp/add-node.log"

nohup $cmd > $log 2>&1 &

tail -n +1 -f $log
```

### dos2unix

> LF 或 CRLF

```bash
dos2unix filename
```

### kill

```bash
kill -HUP $(pgrep -f gunicorn)
kill -USR2 1
pkill -f gunicorn
kill -9 $(pgrep python)
```

gunicorn 钩子与重载时机见 [Flask 路由、模板与请求处理](../python/flask.md)。

### base64

```bash
# OpenSSL 3.0 起 rsautl 已弃用，可改用 openssl pkeyutl -encrypt -pubin -inkey public.pem
echo -n 'qwe'|base64 -w0|openssl rsautl -encrypt -pubin -inkey public.pem|base64 -w0
```

### Linux系统启动过程

> Linux系统的启动过程：内核引导、运行init、系统初始化、建立终端、用户登录系统
>
> 以下为传统 SysV init 的流程；systemd 发行版用 target 取代运行级别。

#### 1、内核引导

> 当计算机打开电源后，首先是BIOS开机自检，按照BIOS中设置的设备的启动设备（通常是硬盘）来启动。操作系统接管软件后，首先读入/boot目录下的内核文件。

```text
操作系统 -> /boot
```

#### 2、运行 init

> init进程是系统所有进程的起点，没有这个进程，系统中任何进程都不会启动。init程序首先是需要读取配置文件/etc/inittab。

```text
操作系统 -> /boot -> init进程
```

#### 3、运行级别

> 许多程序需要开机启动。windows叫做“服务”（service）在linux叫做“守护进程”（daemon）。
>
> init进程的一大任务，就是去运行这些开机启动程序。
>
> 但，不同场合需要启动不同的程序，比如用作服务器时，需要启动apache，用作桌面就不需要。
>
> linux允许为不同的场合，分配不同的开机启动程序，这叫做“运行级别”（runlevel）。也就是，启动时根据“运行级别”，确定要运行哪些程序。

```text
操作系统 -> /boot -> init进程 -> 运行级别
```

linux系统有7个运行级别（runlevel）：

* 运行级别0：系统停机状态，系统默认运行级别不能设为0，否则不能正常启动
* 运行级别1：单用户工作状态，root权限，用户系统维护，禁止远程登录
* 运行级别2：多用户状态（没有NFS）
* 运行级别3：完全的多用户状态（有NFS），登录后进入控制台命令行模式
* 运行级别4：系统未使用，保留
* 运行级别5：x11控制台，登录后进入图形GUI模式
* 运行级别6：系统正常关闭并重启，默认运行级别不能设为6，否则不能正常启动

#### 4、系统初始化

> 在init的配置文件中有这么一行： si::sysinit:/etc/rc.d/rc.sysinit 它调用执行了/etc/rc.d/rc.sysinit，而rc.sysinit是一个bash shell的脚本，它主要是完成一些系统初始化的工作，rc.sysinit是每一个运行级别都要首先运行的重要脚本。
>
> 它主要完成的工作有：激活交换分区，检查磁盘，加载硬件模块以及其它一些需要优先执行的任务。

```text
15:5:wait:/etc/rc.d/rc 5
```

> 这一行表示以5为参数运行/etc/rc.d/rc,/etc/rc.d/rc是一个shell脚本，它接受5作为参数，去执行/etc/rc.d/rc5.d/目录下的所有的rc启动脚本，/etc/rc.d/rc5.d/目录中的这些启动脚本实际上都是一些连接文件，而不是真正的rc启动脚本，真正的rc启动脚本实际上都是放在/etc/rc.d/init.d/目录下。而这些rc启动脚本有着类似的用法，它们接受start、stop、restart、status等参数。

```text
操作系统 -> /boot -> init进程 -> 运行级别 ->/etc/init.d
```

#### 5、建立终端

> rc执行完毕后，返回init。这时基本系统环境已经设置好了，各种守护进程也已经启动了。init接下来会打开6个终端，以便用户登录系统。

#### 6、用户登录系统

> 一般来说，用户的登录方式有三种：

（1）命令行登录

（2）ssh登录

（3）图形界面登录

```text
操作系统 -> /boot -> init进程 -> 运行级别 -> /etc/init.d -> 用户登录
```

#### 7、图形模式与文字模式的切换方式

```bash
# systemd 发行版
systemctl isolate multi-user.target    # 文字模式
systemctl isolate graphical.target     # 图形模式

# 传统 SysV init
init 3    # 文字模式
init 5    # 图形模式
```

```text
操作系统 -> /boot -> init进程 -> 运行级别 -> /etc/init.d -> 用户登录 -> Login shell
```

#### 8、Linux 关机

```text
正确的关机流程为：sync > shutdown > reboot > halt
```