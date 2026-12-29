# containerd、ctr 与 crictl

## 一、先判断是哪一层出了问题

容器运行时正常、镜像可见和 Pod 能启动是三个独立的检查点。先确认操作的是工作负载所在的节点。

| 工具 | 回答的问题 | 常用检查 |
| --- | --- | --- |
| `containerd` | 运行时服务是否正常 | `systemctl status containerd` |
| `ctr` | 指定命名空间下有哪些镜像、容器和任务 | `ctr -n k8s.io images ls` |
| `crictl` | kubelet 通过 CRI 能看到什么 | `crictl info`、`crictl ps -a` |

### 镜像拉取失败的检查顺序

1. 用 `kubectl describe pod POD -n NAMESPACE` 查看 Events，记下节点、镜像完整路径和错误原因。
2. 连接对应节点，先检查运行时和 CRI 端点。下面使用常见的 Linux socket 路径，发行版或 K3s 可能不同。
3. `ctr images ls` 默认命名空间中的镜像可能在 `k8s.io` 中不可见。若镜像存在而 Pod 仍拉取失败，检查拉取策略、镜像名、架构和 Pod 使用的 Secret。
4. 超时优先查 DNS、网络及代理，`x509` 错误检查 CA 与主机名，`unauthorized` 检查仓库权限。不要通过关闭证书校验把配置错误带入生产。

```bash
containerd --version
ctr namespaces list
ctr -n k8s.io images ls
crictl --runtime-endpoint unix:///run/containerd/containerd.sock info
crictl --runtime-endpoint unix:///run/containerd/containerd.sock images
```

恢复后确认 Pod 为 Ready 且没有新的拉取错误。下面的配置片段有不同版本，先用 `containerd config dump` 核对生效的配置结构，输出可能包含凭据，请勿直接公开。

[crictl 节点排查](https://kubernetes.io/docs/tasks/debug/debug-cluster/crictl/) · [containerd 命名空间](https://github.com/containerd/containerd/blob/main/docs/namespaces.md) · [代理与镜像源](../proxy.md) · [BuildKit 与 nerdctl 构建镜像](buildkit.md)

## 二、ctr

### 1、拉取

```bash
ctr i pull docker.io/library/ubuntu:latest

ctr -n k8s.io i pull --plain-http=true <registry-host>:30002/library/ubuntu_armv8_edge:1.1
https_proxy=http://<proxy-host>:1080 http_proxy=http://<proxy-host>:1080 ctr -n k8s.io i pull registry.k8s.io/pause:3.2

```

### 2、查看

```bash
ctr c ls
ctr -n k8s.io i ls -q
```

### 3、运行

```bash
ctr run -t docker.io/library/ubuntu:latest test bash
ctr run -d docker.io/library/ubuntu:latest test bash
```

### 4、删除

```bash
ctr c rm test
```

### 5、导入导出镜像

```bash
bzip2 -cd aaa_v1.0.0_image_amd64.tar.bz2 | k3s ctr -n k8s.io i import -
```

```bash
docker save aaa:v1.0.0 | bzip2 > aaa_v1.0.0_image_amd64.tar.bz2
```

`ctr` 没有 `containers export` 子命令（镜像导出用 `ctr images export`）。导出容器根文件系统可先挂载其快照再打包：

```bash
ctr snapshots mounts /tmp/rootfs <container_id>
# 执行上面输出的 mount 命令后打包
tar -C /tmp/rootfs -cf exported-fs.tar .
```

```bash
ctr -n default i export /dev/stdout docker.io/library/myimage:latest |ctr -n k8s.io i import -
```

### 6、推送镜像

```bash
ctr -n k8s.io i push -k <registry-host>:5000/test:1.0.0
```

## 三、crictl

> crictl 通过 `/etc/crictl.yaml` 或 `--runtime-endpoint` 指定 CRI 端点，未配置时依次尝试常见运行时的默认 socket；它不读取 containerd 的 `/etc/containerd/config.toml`。

```bash
crictl -D pull 127.0.0.1:5000/test:1.0.0
```

## 四、仓库信任配置

> 下面两段是 containerd 1.x 的旧版 CRI 配置写法（`io.containerd.grpc.v1.cri`），containerd 2.x 已移除，改用 certs.d 的 hosts.toml（见第六节末尾）。

```bash
vim /etc/containerd/config.toml
```

```text
...
    [plugins."io.containerd.grpc.v1.cri".registry]

      [plugins."io.containerd.grpc.v1.cri".registry.configs]
        [plugins."io.containerd.grpc.v1.cri".registry.configs."easzlab.io.local:5000".tls]
          insecure_skip_verify = true

      [plugins."io.containerd.grpc.v1.cri".registry.mirrors]
        [plugins."io.containerd.grpc.v1.cri".registry.mirrors."easzlab.io.local:5000"]
          endpoint = ["http://easzlab.io.local:5000"]
...
```

```bash
systemctl restart containerd
```

## 五、仓库用户名密码

```bash
vim /etc/containerd/config.toml
```

```text
...
      [plugins."io.containerd.grpc.v1.cri".registry.mirrors]
        [plugins."io.containerd.grpc.v1.cri".registry.mirrors."easzlab.io.local:5000"]
          endpoint = ["http://easzlab.io.local:5000"]

      [plugins."io.containerd.grpc.v1.cri".registry.configs."easzlab.io.local:5000".auth]
        username = "xxx"
        password = "xxx"
...
```

## 六、version = 3

> containerd 2.x 的配置结构（`version = 3`），与上面 1.x 片段不同。

```toml
version = 3
root = "/var/lib/containerd"
state = "/run/containerd"
temp = ''
disabled_plugins = []
required_plugins = []
oom_score = 0
imports = []

[grpc]
  address = "/run/containerd/containerd.sock"
  tcp_address = ''
  tcp_tls_ca = ''
  tcp_tls_cert = ''
  tcp_tls_key = ''
  uid = 0
  gid = 0
  max_recv_message_size = 16777216
  max_send_message_size = 16777216

[ttrpc]
  address = ''
  uid = 0
  gid = 0

[debug]
  address = ''
  uid = 0
  gid = 0
  level = ''
  format = ''

[metrics]
  address = ''
  grpc_histogram = false

[plugins]
  [plugins.'io.containerd.cri.v1.images']
    snapshotter = 'overlayfs'
    disable_snapshot_annotations = true
    discard_unpacked_layers = false
    max_concurrent_downloads = 3
    concurrent_layer_fetch_buffer = 0
    image_pull_progress_timeout = '5m0s'
    image_pull_with_sync_fs = false
    stats_collect_period = 10
    use_local_image_pull = false

    [plugins.'io.containerd.cri.v1.images'.pinned_images]
      sandbox = 'registry.k8s.io/pause:3.9'

    [plugins.'io.containerd.cri.v1.images'.registry]
      config_path = '/etc/containerd/certs.d'

    [plugins.'io.containerd.cri.v1.images'.image_decryption]
      key_model = 'node'

  [plugins.'io.containerd.cri.v1.runtime']
    enable_selinux = false
    selinux_category_range = 1024
    max_container_log_line_size = 16384
    disable_apparmor = false
    restrict_oom_score_adj = false
    disable_proc_mount = false
    unset_seccomp_profile = 'localhost//etc/containerd/seccomp/default.json'
    tolerate_missing_hugetlb_controller = true
    disable_hugetlb_controller = true
    device_ownership_from_security_context = false
    ignore_image_defined_volumes = false
    netns_mounts_under_state_dir = false
    enable_unprivileged_ports = false
    enable_unprivileged_icmp = false
    enable_cdi = true
    cdi_spec_dirs = ['/etc/cdi', '/var/run/cdi']
    drain_exec_sync_io_timeout = '0s'
    ignore_deprecation_warnings = []

    [plugins.'io.containerd.cri.v1.runtime'.containerd]
      default_runtime_name = 'runc'
      ignore_blockio_not_enabled_errors = false
      ignore_rdt_not_enabled_errors = false

      [plugins.'io.containerd.cri.v1.runtime'.containerd.runtimes]
        [plugins.'io.containerd.cri.v1.runtime'.containerd.runtimes.runc]
          runtime_type = 'io.containerd.runc.v2'
          runtime_path = ''
          pod_annotations = []
          container_annotations = []
          privileged_without_host_devices = false
          privileged_without_host_devices_all_devices_allowed = false
          cgroup_writable = false
          base_runtime_spec = ''
          cni_conf_dir = ''
          cni_max_conf_num = 0
          snapshotter = ''
          sandboxer = 'podsandbox'
          io_type = ''

          [plugins.'io.containerd.cri.v1.runtime'.containerd.runtimes.runc.options]
            BinaryName = ''
            CriuImagePath = ''
            CriuWorkPath = ''
            IoGid = 0
            IoUid = 0
            NoNewKeyring = false
            Root = ''
            ShimCgroup = ''
            SystemdCgroup = true

    [plugins.'io.containerd.cri.v1.runtime'.cni]
      bin_dir = ''
      bin_dirs = ['/opt/cni/bin']
      conf_dir = '/etc/cni/net.d'
      max_conf_num = 1
      setup_serially = false
      conf_template = '/etc/cni/net.d/10-default.conf'
      ip_pref = ''
      use_internal_loopback = false

  [plugins.'io.containerd.differ.v1.erofs']
    mkfs_options = []

  [plugins.'io.containerd.gc.v1.scheduler']
    pause_threshold = 0.02
    deletion_threshold = 0
    mutation_threshold = 100
    schedule_delay = '0s'
    startup_delay = '100ms'

  [plugins.'io.containerd.grpc.v1.cri']
    disable_tcp_service = true
    stream_server_address = '127.0.0.1'
    stream_server_port = '0'
    stream_idle_timeout = '4h0m0s'
    enable_tls_streaming = false

    [plugins.'io.containerd.grpc.v1.cri'.x509_key_pair_streaming]
      tls_cert_file = ''
      tls_key_file = ''

  [plugins.'io.containerd.image-verifier.v1.bindir']
    bin_dir = '/opt/containerd/image-verifier/bin'
    max_verifiers = 10
    per_verifier_timeout = '10s'

  [plugins.'io.containerd.internal.v1.opt']
    path = '/opt/containerd'

  [plugins.'io.containerd.internal.v1.tracing']

  [plugins.'io.containerd.metadata.v1.bolt']
    content_sharing_policy = 'shared'
    no_sync = false

  [plugins.'io.containerd.monitor.container.v1.restart']
    interval = '10s'

  [plugins.'io.containerd.monitor.task.v1.cgroups']
    no_prometheus = false

  [plugins.'io.containerd.nri.v1.nri']
    disable = false
    socket_path = '/var/run/nri/nri.sock'
    plugin_path = '/opt/nri/plugins'
    plugin_config_path = '/etc/nri/conf.d'
    plugin_registration_timeout = '5s'
    plugin_request_timeout = '2s'
    disable_connections = false

  [plugins.'io.containerd.runtime.v2.task']
    platforms = ['linux/amd64']

  [plugins.'io.containerd.service.v1.diff-service']
    default = ['overlay','walking']
    sync_fs = false

  [plugins.'io.containerd.service.v1.tasks-service']
    blockio_config_file = ''
    rdt_config_file = ''

  [plugins.'io.containerd.shim.v1.manager']
    env = []

  [plugins.'io.containerd.snapshotter.v1.blockfile']
    root_path = ''
    scratch_file = ''
    fs_type = ''
    mount_options = []
    recreate_scratch = false


  [plugins.'io.containerd.snapshotter.v1.btrfs']
    root_path = ''

  [plugins.'io.containerd.snapshotter.v1.devmapper']
    root_path = ''
    pool_name = ''
    base_image_size = ''
    async_remove = false
    discard_blocks = false
    fs_type = ''
    fs_options = ''

  [plugins.'io.containerd.snapshotter.v1.erofs']
    root_path = ''
    ovl_mount_options = []
    enable_fsverity = false
    set_immutable = false

  [plugins.'io.containerd.snapshotter.v1.native']
    root_path = ''

  [plugins.'io.containerd.snapshotter.v1.overlayfs']
    root_path = ''
    upperdir_label = false
    sync_remove = false
    slow_chown = false
    mount_options = []

  [plugins.'io.containerd.snapshotter.v1.zfs']
    root_path = ''

  [plugins.'io.containerd.tracing.processor.v1.otlp']

  [plugins.'io.containerd.transfer.v1.local']
    max_concurrent_downloads = 3
    concurrent_layer_fetch_buffer = 0
    max_concurrent_uploaded_layers = 3
    check_platform_supported = false
    config_path = ''

[cgroup]
  path = ''

[timeouts]
  'io.containerd.timeout.bolt.open' = '0s'
  'io.containerd.timeout.cri.defercleanup' = '1m0s'
  'io.containerd.timeout.metrics.shimstats' = '2s'
  'io.containerd.timeout.shim.cleanup' = '5s'
  'io.containerd.timeout.shim.load' = '5s'
  'io.containerd.timeout.shim.shutdown' = '3s'
  'io.containerd.timeout.task.state' = '2s'

[stream_processors]
  [stream_processors.'io.containerd.ocicrypt.decoder.v1.tar']
    accepts = ['application/vnd.oci.image.layer.v1.tar+encrypted']
    returns = 'application/vnd.oci.image.layer.v1.tar'
    path = 'ctd-decoder'
    args = ['--decryption-keys-path', '/etc/containerd/ocicrypt/keys']
    env = ['OCICRYPT_KEYPROVIDER_CONFIG=/etc/containerd/ocicrypt/ocicrypt_keyprovider.conf']

  [stream_processors.'io.containerd.ocicrypt.decoder.v1.tar.gzip']
    accepts = ['application/vnd.oci.image.layer.v1.tar+gzip+encrypted']
    returns = 'application/vnd.oci.image.layer.v1.tar+gzip'
    path = 'ctd-decoder'
    args = ['--decryption-keys-path', '/etc/containerd/ocicrypt/keys']
    env = ['OCICRYPT_KEYPROVIDER_CONFIG=/etc/containerd/ocicrypt/ocicrypt_keyprovider.conf']
```

### 本地镜像源配置

带端口的目录名可用 `image.text.com_5000_` 或 `image.text.com:5000`（containerd 按此顺序查找），修改 hosts.toml 无需重启 containerd。

```bash
cd /etc/containerd/certs.d/
mkdir image.text.com_5000_
cd image.text.com_5000_
vim hosts.toml
```

```toml
[host."https://image.text.com:5000"]
    skip_verify = true
```

## 七、其他

### 1、解压 OCI 镜像

```bash
ctr i export - docker.io/library/vm1:1.0.0 | tar xvf -
find blobs/sha256/* -size +4k |xargs -n 1 tar -xvf
```
