# Android 调试桥（ADB）

[Android 官方 ADB 文档](https://developer.android.com/tools/adb)

## 1、连接、安装

设备进入adb模式

```bash
adb connect 192.168.1.27:5555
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
