# Ionic 与 Cordova 构建 Android 应用

## 1、准备 npm

参照[Node.js 环境](../nodejs.md)确认 `node -v` 和 `npm -v`。这是旧版 Gradle 4.10 环境记录。重建前先从原项目取出 Cordova Android 平台、JDK、SDK 和 Gradle 的版本组合。安装包调试见 [ADB](../linux/adb.md)。

## 2、安装ionic cordova

```bash
npm install -g  ionic cordova
```

## 3、安装gradle

```bash
wget https://services.gradle.org/distributions/gradle-4.10-bin.zip
cd /opt/
unzip gradle-4.10-bin.zip
export PATH=$PATH:/opt/gradle-4.10/bin
```

## 4、下载android SDK

```bash
cd /opt && wget https://dl.google.com/android/repository/sdk-tools-linux-3859397.zip
unzip sdk-tools-linux-3859397.zip -d android-sdk-linux
```

## 5、修改环境变量

```bash
export ANDROID_HOME="/opt/android-sdk-linux"
export PATH="$ANDROID_HOME/tools:$ANDROID_HOME/platform-tools:$PATH"
source /etc/profile
echo $ANDROID_HOME
```

## 6、更新build工具

```bash
cd /opt/android-sdk-linux
tools/bin/sdkmanager --update
tools/bin/sdkmanager "platforms;android-26" "build-tools;26.0.2" "extras;google;m2repository" "extras;android;m2repository"
tools/bin/sdkmanager --licenses
tools/bin/sdkmanager --list
```

## 7、更新缺少的依赖

```bash
tools/bin/sdkmanager "extras;m2repository;com;android;support;constraint;constraint-layout;1.0.0-alpha9"
tools/bin/sdkmanager "extras;m2repository;com;android;support;constraint;constraint-layout-solver;1.0.0-alpha9"
```

## 8、编译

```bash
ionic cordova build android --prod --release
```
