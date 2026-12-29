# Atlas 驱动构建

## 一、准备内核SDK

记录目标设备架构、内核版本、配置文件和编译器版本。为目标内核准备匹配的源码、构建产物和头文件。交叉编译时以目标设备的版本为准。驱动构建完用 `modinfo -F vermagic 模块路径` 核对版本标识。

## 二、安装编译环境

```bash
DEBIAN_FRONTEND=noninteractive apt install -y gcc dracut git make libncurses-dev libelf-dev bison flex libssl-dev bc u-boot-tools vim
```

## 三、编译

> 原示例仓库 `hlyani/atlas` 已无法公开访问，复现需要自行准备下列驱动包和构建工具。

### 1、下载解压 makeself

```bash
mkdir rebuild
cd rebuild
wget https://github.com/megastep/makeself/archive/release-2.4.0.tar.gz
tar -zxvf release-2.4.0.tar.gz
```

### 2、解压driver驱动包

```bash
./A300-3000-3010-npu-driver_20.2.0_linux-aarch64.run --noexec --extract=./tmp
```

### 3、解压repack包

```bash
tar -zxvf A300-3000-npu-driver-repack-tools_20.2.0.tar.gz --strip-components 1
```

### 4、重构

```bash
bash build.sh ./makeself-release-2.4.0/makeself.sh tmp/ A300-3000-3010-npu-driver_20.2.0_linux_XXX-aarch64.run
```
