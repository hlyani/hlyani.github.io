# YUM 安装时的文件冲突

先保存报错中列出的文件路径、已安装包和待安装包。文件名相同的两个包可能来自不同仓库，也可能是拆包前后的两个版本。

## 查清归属

把变量改成实际路径。第一条查询当前系统，第二条读取下载到本机的 RPM。

```bash
file=/path/from/error
rpm_file=/path/to/candidate.rpm
rpm -qf "$file"
rpm -qpl "$rpm_file" | grep -Fx -- "$file"
rpm -qp --queryformat '%{NAME} %{VERSION}-%{RELEASE} %{ARCH}\n' "$rpm_file"
```

## 验证处理结果

优先统一仓库、架构和包版本，先预览事务中的升级、降级和卸载项。`--replacefiles` 可能覆盖其他包管理的文件，尤其不能对目录中的全部 RPM 批量使用。安装完成后再次运行 `rpm -qf`，检查归属是否符合预期，并验证受影响的服务。
