# 嵌套虚拟化

嵌套虚拟化分两层检查。物理宿主机需要启用对应模块参数，第一层虚拟机还要能看到 vmx 或 svm 标志并访问 `/dev/kvm`。卸载内核模块前先确认没有运行中的虚拟机。

示例基于 CentOS 7（3.10 内核），当时 nested 默认关闭；较新内核通常默认开启，先查看参数值，已是 `Y` 就无需重载模块。AMD 平台对应模块为 `kvm_amd`，操作方式相同。

## 1、查看内核版本

```text
[root@kvm ~]# uname -r
3.10.0-327.el7.x86_64
```

## 2、查看 nested 引导参数，默认不开启，需要重新加载模块，并修改它的引导参数

```text
[root@kvm ~]# cat /sys/module/kvm_intel/parameters/nested
N
```

## 3、移除 kvm_intel 模块，移除前先关闭所有虚拟机，不然会报错

```bash
rmmod kvm_intel
# 或
modprobe -r kvm_intel
```

## 4、重新加载并开启 nested 功能

```bash
modprobe kvm_intel nested=1
```

## 5、再次查看 nested 引导参数

```text
[root@kvm ~]# cat /sys/module/kvm_intel/parameters/nested
Y
```

## 6、以上开启 nested 的方式在重启的时候失效，如果需要永久生效可以通过如下方式

```bash
echo "options kvm-intel nested=1" >> /etc/modprobe.d/kvm_intel.conf
```