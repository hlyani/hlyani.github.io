# QEMU Guest Agent 配置

QEMU Guest Agent 通信需要宿主机提供通道，客户机内也要运行代理。检查实例 XML 中的 channel 和客户机服务状态，镜像元数据只能说明创建时的配置意图。

## 1、配置nova

```bash
nova image-meta <镜像ID> set hw_qemu_guest_agent=yes
```

> 旧 nova CLI 写法。统一 CLI 等价命令：`openstack image set --property hw_qemu_guest_agent=yes <镜像ID>`。

## 2、配置glance

```bash
glance image-create --name cirros \
--disk-format raw \
--container-format bare \
--file cirros-0.3.3-x86_64-disk.raw \
--public \
--property hw_qemu_guest_agent=yes \
--progress
```

> 旧 glance CLI 写法，`--public` 后来被 `--visibility public` 取代。统一 CLI 等价命令：`openstack image create --disk-format raw --container-format bare --file cirros-0.3.3-x86_64-disk.raw --property hw_qemu_guest_agent=yes --private cirros`。镜像属性对照见[OpenStack 镜像制作与属性配置](make_openstack_image.md)。

## 3、可以通过命令来读取虚拟机内部真实 ip

```bash
virsh qemu-agent-command instance-xxx '{"execute":"guest-network-get-interfaces"}' 

virsh qemu-agent-command instance-00000083 '{"execute":"guest-info"}' |python -m json.tool

virsh qemu-agent-command instance-00000083 '{"execute":"guest-file-open", "arguments":{"path":"/proc/cpuinfo","mode":"r"}}'

virsh qemu-agent-command instance-00000083 '{"execute":"guest-file-read", "arguments":{"handle":1003,"count":10000}}'
```

## 4、已有功能

> 以下为早期版本（原文记为 qga 1.5.50）的命令集记录：当时 Linux 已实现全部功能，Windows 仅支持带 `*` 的命令。Windows 端支持范围随 virtio-win/QEMU 版本不断扩大，实际以 `guest-info` 返回为准。

- `guest-sync-delimited`*：宿主机发送一个int数字给qga，qga返回这个数字，并且在后续返回字符串响应中加入ascii码为0xff的字符，其作用是检查宿主机与qga通信的同步状态，主要用在宿主机上多客户端与qga通信的情况下客户端间切换过程的状态同步检查，比如有两个客户端A、B，qga发送给A的响应，由于A已经退出，目前B连接到qga的socket，所以这个响应可能被B收到，如果B连接到socket之后，立即发送该请求给qga，响应中加入了这个同步码就能区分是A的响应还是B的响应；在qga返回宿主机客户端发送的int数字之前，qga返回的所有响应都要忽略；
- `guest-sync`*：与上面相同，只是不在响应中加入0xff字符；
- `guest-ping`*：Ping the guest agent, a non-error return implies success；
- `guest-get-time`*：获取虚拟机时间（返回值为相对于1970-01-01 in UTC，Time in nanoseconds.）；
- `guest-set-time`*：设置虚拟机时间（输入为相对于1970-01-01 in UTC，Time in nanoseconds.）；
- `guest-info`*：返回qga支持的所有命令；
- `guest-shutdown`*：关闭虚拟机（支持halt、powerdown、reboot，默认动作为powerdown）；
- `guest-file-open`：打开虚拟机内的某个文件（返回文件句柄）；
- `guest-file-close`：关闭打开的虚拟机内的文件；
- `guest-file-read`：根据文件句柄读取虚拟机内的文件内容（返回base64格式的文件内容）；
- `guest-file-write`：根据文件句柄写入文件内容到虚拟机内的文件；
- `guest-file-seek`：Seek to a position in the file, as with fseek(), and return the current file position afterward. Also encapsulates ftell()'s functionality, just Set offset=0, whence=SEEK_CUR；
- `guest-file-flush`：Write file changes bufferred in userspace to disk/kernel buffers；
- `guest-fsfreeze-status`：Get guest fsfreeze state. error state indicates；
- `guest-fsfreeze-freeze`：Sync and freeze all freezable, local guest filesystems；
- `guest-fsfreeze-thaw`：Unfreeze all frozen guest filesystems；
- `guest-fstrim`：Discard (or "trim") blocks which are not in use by the filesystem；
- `guest-suspend-disk`*：Suspend guest to disk；
- `guest-suspend-ram`*：Suspend guest to ram；
- `guest-suspend-hybrid`：Save guest state to disk and suspend to ram（This command requires the pm-utils package to be installed in the guest.）；
- `guest-network-get-interfaces`：Get list of guest IP addresses, MAC addresses and netmasks；
- `guest-get-vcpus`：Retrieve the list of the guest's logical processors；
- `guest-set-vcpus`：Attempt to reconfigure (currently: enable/disable) logical processors inside the guest。
