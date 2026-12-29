# 搭建离线 APT 仓库

只需要换源时，参见[客户端软件源配置](../linux_source.md)。

> 文中 `192.0.2.x` 为文档保留的示例地址，使用时替换为实际服务器地址。

## 一、国内常用镜像站地址

| 网址                                  | 官方镜像站         |
| :------------------------------------ | :----------------- |
| https://developer.aliyun.com/mirror/  | 阿里云             |
| https://mirrors.huaweicloud.com/home  | 华为               |
| http://mirrors.163.com/               | 网易               |
| https://mirrors.cloud.tencent.com/    | 腾讯               |
| https://mirrors.tuna.tsinghua.edu.cn/ | 清华大学开源软件镜像站 |
| http://mirrors.pku.edu.cn/Mirrors     | 北京大学           |
| http://mirrors.hust.edu.cn/           | 华中科技大学       |
| https://chinanet.mirrors.ustc.edu.cn/ | 中国科学技术大学   |

## 二、apt 下载软件做离线源

### 1、拷贝所需安装软件包

通过 apt-get 安装的软件包缓存在 `/var/cache/apt/archives` 目录下：

```bash
cp /var/cache/apt/archives/* /home/package
```

### 2、生成软件包信息（含有重要的包的依赖关系）

```bash
apt-get install dpkg-dev

dpkg-scanpackages package /dev/null | gzip > packs/Packages.gz

dpkg-scanpackages pools override > dists/trusty/main/binary-i386/Packages

dpkg-scanpackages pools override > dists/trusty/main/binary-amd64/Packages
```

`/dev/null` 位置的参数用于指定一个 override 文件，文件名不限，作用是重写覆盖 deb 软件包中控制文件的某些定义。它的第一行格式如下，一行对应一个软件包：

```text
package priority section
```

- package 指定所要修改的软件包。
- priority 有 low、medium、high 三个值。
- section 用来指定软件包属于哪个 section。

如果不需要对 deb 软件包做任何修改，就可以像例子中那样直接指定 `/dev/null` 文件。

### 3、添加本地源

apt 命令每次都会读取 `/etc/apt/sources.list` 源列表（可以添加多个源）。编辑该文件，在第一行添加自己的本地源，如：

```text
deb http://192.0.2.161/ packs/

# deb file:///home packs/
```

要注意中间的空格。

### 4、打包本地源

将 `/etc/apt/sources.list` 文件拷贝到 packages 目录下，将 packages 文件夹打包、备份，以便使用。

### 5、如何使用本地源

将 packages 压缩包放到 `/` 目录（该目录只要和添加的本地源路径一致即可，以便 apt 能找到源）下解压，备份本机的 sources.list，将 packages 目录下的 sources.list 拷贝到 `/etc/apt/` 目录下。修改 `/etc/apt/sources.list` 之后一般会运行下面两个命令进行更新升级：

```bash
sudo apt-get update
sudo apt-get dist-upgrade
```

其中：

- update：取回更新的软件包列表信息。
- dist-upgrade：发布版升级。

然后就可以离线安装了：`apt-get install xxxx`。

## 三、使用 apt-mirror 建立本地 ubuntu 源

### 1、安装 apt-mirror

```bash
apt-get install apt-mirror
```

### 2、创建放镜像的文件夹

例如将镜像等文件放在 `/service/ubuntu` 文件夹下，并新建以下文件夹（mirror.list 里面提示要事先新建以下文件夹）：

```text
/service/ubuntu
/service/ubuntu/mirror
/service/ubuntu/skel
/service/ubuntu/var
```

### 3、配置 apt-mirror

```bash
vim /etc/apt/mirror.list
```

```text
############# config ##################
#
# set base_path /var/spool/apt-mirror
#
# if you change the base path you must create the directories below with write privlages
#
# set mirror_path  $base_path/mirror
# set skel_path $base_path/skel
# set var_path    $base_path/var
# set cleanscript $var_path/clean.sh
# set defaultarch  <running host architecture>

#我们添加或更改如下内容：
set base_path /service/ubuntu

set mirror_path  $base_path/mirror
set skel_path $base_path/skel
set var_path    $base_path/var
set cleanscript $var_path/clean.sh
set nthreads    20
set _tilde 0
#
############# end config ##############

#我们把常用的软件同步过来就够用了（示例为 Ubuntu 8.04 hardy，按实际发行版代号替换）
deb-i386 http://archive.ubuntu.com/ubuntu hardy main restricted universe multiverse
deb-i386 http://archive.ubuntu.com/ubuntu hardy-updates main restricted universe multiverse
deb-i386 http://archive.ubuntu.com/ubuntu hardy-backports main restricted universe multiverse
deb-i386 http://archive.ubuntu.com/ubuntu hardy-security main restricted universe multiverse
deb-i386 http://archive.ubuntu.com/ubuntu hardy-proposed main restricted universe multiverse

#当某些软件包在服务器端进行了升级，或者服务器端不再需要这些软件包时，我们使用了 apt-mirror与服务器同步后，会在本地的$var_path/下生成一个clean.sh的脚本，列出了遗留在本地的旧版本和无用的软件包，你可以手动运行这个脚本来删除遗留在本地的且不需要用的软件包
clean http://archive.ubuntu.com/ubuntu
```

- 如果用 amd64 位架构下的包，可以加上 `deb-amd64` 的标记。
- 如果什么都不加，直接使用 `deb http...` 这种格式，则在同步时只同步当前系统所使用的架构下的软件包。比如一个 64 位系统，直接 `deb http...` 只同步 64 位的软件包。如果还嫌麻烦，直接去改 `set defaultarch <running host architecture>` 这个参数就好，比如改成 `set defaultarch i386`，这样使用 `deb http...` 格式时只同步 i386 的软件包。
- 如果你还想要源码，可以把源码也加到 mirror.list 里面同步过来，比如加上 `deb-src` 这样的标记。想要其他的东西也可以追加相应的标记来完成。

### 4、配置好后指定的镜像进行同步

```bash
apt-mirror
```

> 如果是第一次同步，官方镜像可能需要几天时间才能同步完整，如果与国内源进行同步，只同步常用软件，平均1秒钟网速1MB（Byte）要同步30G左右的数据，大概需要5-8小时的时间才能同步完整。

### 5、清理无用软件包

同步完成后，可以利用 clean.sh 清理无用软件包（本文档以 `set base_path /service/ubuntu` 为例）：

```bash
bash /service/ubuntu/var/clean.sh
```

### 6、使用 Apache 发布源镜像

#### 1、配置 apache2

```bash
vim httpd.conf
```

```apache
#<Directory />
#    AllowOverride none
#    Require all denied
#</Directory>

#改成
<Directory />
    Options FollowSymLinks
    AllowOverride None
    Order deny,allow
    allow from all
</Directory>

#在<IfModule alias_module> 节点中增加虚拟目录
<IfModule alias_module>
    Alias /ubuntu /workspace/ubuntu/mirror/mirrors.163.com/ubuntu
</IfModule>
#添加虚拟目录的权限
<Directory "/workspace/ubuntu/mirror/mirrors.163.com/ubuntu">
      Options Indexes FollowSymLinks
      AllowOverride None
        Require all granted
</Directory>

#由于有opengrok 做了个tomcat的端口转发
ProxyPass /source http://localhost:8081/source
ProxyPassReverse /source http://localhost:8081/source
```

> `Order deny,allow` / `allow from all` 是 Apache 2.2 的访问控制语法，`Require all granted` 是 2.4 的语法，按实际版本选用，不要混用。

#### 2、重启 apache

```bash
service apache2 restart
```

#### 3、客户端配置 sources.list

```bash
vim /etc/apt/sources.list
```

```text
deb [arch=amd64] http://192.0.2.184/ubuntu/ trusty main restricted
deb [arch=amd64] http://192.0.2.184/ubuntu/ trusty-updates main restricted
deb [arch=amd64] http://192.0.2.184/ubuntu/ trusty universe
deb [arch=amd64] http://192.0.2.184/ubuntu/ trusty-updates universe
deb [arch=amd64] http://192.0.2.184/ubuntu/ trusty multiverse
deb [arch=amd64] http://192.0.2.184/ubuntu/ trusty-updates multiverse
deb [arch=amd64] http://192.0.2.184/ubuntu/ trusty-backports main restricted universe multiverse
deb [arch=amd64] http://192.0.2.184/ubuntu/ trusty-security main restricted
deb [arch=amd64] http://192.0.2.184/ubuntu/ trusty-security universe
deb [arch=amd64] http://192.0.2.184/ubuntu/ trusty-security multiverse
```

#### 4、更新源

```bash
apt-get update
```