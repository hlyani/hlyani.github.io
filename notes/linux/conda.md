# Conda 环境管理

Conda 管理软件包和环境。Miniconda 只提供基础工具，适合按项目安装依赖；Anaconda 预装常见数据分析工具，适合需要现成工具集的桌面环境。

## 安装与初始化

Linux x86_64 可以从 [Miniconda 镜像目录](https://mirrors.tuna.tsinghua.edu.cn/anaconda/miniconda/) 下载对应架构的安装脚本。核对校验和后执行，下面假定安装到默认用户目录。

```bash
bash Miniconda3-latest-Linux-x86_64.sh
~/miniconda3/bin/conda init bash
```

重新打开终端。Zsh 用户将 `bash` 参数改为 `zsh`，Windows 用户可用 Anaconda Prompt。执行 `conda --version` 和 `conda info --envs` 确认安装位置。

## 安装源与回退

先查看现有来源。临时换源用 `-c`，避免改变所有环境。修改长期设置前备份 `.condarc`。

```bash
conda config --show-sources
conda config --show channels
conda config --set show_channel_urls yes
conda create -n env310 --override-channels -c https://mirrors.tuna.tsinghua.edu.cn/anaconda/pkgs/main/ python=3.10 numpy matplotlib
```

如果需要额外渠道，按项目选择 `conda-forge` 或 `bioconda`。已长期添加的渠道可用 `conda config --remove channels CHANNEL_URL` 移除。

## 使用与验证

```bash
conda activate env310
python -c "import sys, numpy; print(sys.executable, numpy.__version__)"
conda install scipy
conda list
conda update scipy
conda remove scipy
conda env export --from-history > environment.yml
conda deactivate
conda create --name env310-copy --clone env310
conda env list
```

首次验证时，解释器路径应指向 `env310`。可用 `conda env create -f environment.yml` 在另一台机器上重建环境。

## 清理

删除前先用 `conda env list` 核对当前环境和副本，仅移除不再需要的副本。

```bash
conda env remove -n env310-copy
conda clean --all --dry-run
conda config --set auto_activate_base false
```

要恢复自动激活，把 `false` 改成 `true`。卸载前先导出环境，再运行 `conda init --reverse --all` 撤销终端初始化，最后核对安装目录和用户配置后再清理。

[Conda 环境管理文档](https://docs.conda.io/projects/conda/en/stable/user-guide/tasks/manage-environments.html) · [pip 与 uv 换源](../pip.md)
