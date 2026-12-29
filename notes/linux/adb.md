# Android 调试桥（ADB）

同时连接真机与模拟器时，先通过 `adb devices -l` 确认目标。将序列号传给 `adb -s 序列号 shell`，避免把安装或调试指令发到另一台设备。

[Android 官方 ADB 文档](https://developer.android.com/tools/adb)

## 1、连接、安装

设备进入adb模式

```bash
# 设备需先开启网络 adb（如先执行 adb tcpip 5555）；192.0.2.x 为示例地址
adb connect 192.0.2.27:5555
adb install app.apk
```

## 2、查看

```bash
adb devices
```

## 3、服务管理

```bash
adb kill-server
adb start-server
```

## 4、卸载

```bash
adb shell pm list packages
adb shell pm uninstall --user 0 APP_NAME
```
