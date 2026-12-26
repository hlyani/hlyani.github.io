# OpenStack Windows 虚拟机分辨率问题

## 先区分显示路径

1. 对照控制台与远程桌面的分辨率。如果只有远程桌面受限，先检查客户端的显示尺寸与缩放设置。
2. 如果两边都受限，在 Windows 设备管理器里查看显示适配器名称、驱动状态与可选分辨率。
3. 查看 `openstack server show <实例ID>` 确认来源。镜像启动时用 `openstack image show <镜像ID>` 检查 `properties` 中的 `hw_video_model`。从卷启动还要核对启动卷的镜像元数据。

## 验证修改是否生效

在测试镜像上按[镜像制作与属性对照表](make_openstack_image.md)选择显示设备。使用相同规格创建测试实例，比较驱动识别结果与可选分辨率。更新 Glance 中的镜像属性不会直接改变已运行实例的虚拟硬件。

[历史案例](https://zhuanlan.zhihu.com/p/26670418) · [驱动与镜像属性](https://wiki.openstack.org/wiki/VirtDriverImageProperties)
