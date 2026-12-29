# 区分当前系统运行环境

在使用 systemd 的 Linux 上先运行 `systemd-detect-virt`。如需分别检查虚拟机和容器，可加 `--vm` 或 `--container`。`dmidecode` 读取固件提供的 SMBIOS 信息，产品名只能作为线索。共享输出前去掉序列号。

## 一、物理机

```text
dmidecode -s system-product-name

X10DRH
```

## 二、虚拟机

### 1、kvm

```text
dmidecode -s system-product-name

KVM
```

### 2、OpenStack

```text
dmidecode -s system-product-name

OpenStack Nova
```

### 3、VMware

```text
dmidecode -s system-product-name

VMware Virtual Platform
```

### 4、VirtualBox

```text
dmidecode -s system-product-name

VirtualBox
```

## 三、容器

### 1、docker

> docker 容器通常会在 `/` 目录下有一个 `.dockerenv` 文件，老版本可能是 `.dockerinit` 文件。该文件只是线索：部分 containerd/CRI-O 环境也可能保留或缺失此文件，需结合 cgroup 判断。

```text
ls /*docker*

/.dockerenv
```

> 或者直接通过查看cgroup信息中是否包含docker字段。

```bash
cat /proc/1/cgroup
```

### 2、K8S

> 查看环境变量

```bash
env | grep KUBE
```

> 原环境的经验：根目录有 docker 标记文件且 env 有 k8s 环境变量时，容器运行时多为 docker，否则可能是 containerd。此判断不绝对，以 cgroup 中的运行时字段为准。

```text
cat /proc/1/cgroup|grep docker

11:pids:/kubepods.slice/kubepods-burstable.slice/kubepods-burstable-pod10cb94c2_305c_4edd_99d0_09428515a8c7.slice/cri-containerd-272a744e650bf5f6e13a3f83ee21f9f8bb4d8a527d3656db057e1f21b10b0871.scope
```

> 上例 cgroup 路径中出现 `cri-containerd`，说明该 Pod 的容器运行时是 containerd 而不是 docker。
