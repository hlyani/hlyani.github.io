# yq 读取与修改 YAML

使用 [Mike Farah 的 yq v4](https://mikefarah.gitbook.io/yq/)。用 `yq --version` 确认实现和主版本，同名工具的参数可能不同。

## 准备样本

保存为 `a.yaml`。

```yaml
hl:
  yani: bbb
  replicas: 2
```

## 先预览，再修改副本

```bash
yq '.hl.yani' a.yaml
yq '.hl.replicas = 3' a.yaml
yq '.hl.replicas' a.yaml
```

第一条输出 `bbb`。第二条打印修改后的整份文档，第三条仍应输出 `2`。

```bash
if test -e a-test.yaml || test -L a-test.yaml; then
  echo '目标已存在，请选择新文件名'
else
  cp a.yaml a-test.yaml &&
    yq -i '.hl.replicas = 3' a-test.yaml &&
    diff -u a.yaml a-test.yaml
fi
```

仅在 `a-test.yaml` 尚不存在的目录里试验。差异应只有副本数从 2 变为 3。若 `diff` 返回 1，表示两个文件内容不同。处理 Kubernetes 多文档清单前还要按资源类型和名称限定范围。
