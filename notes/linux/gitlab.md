# GitLab、Runner 与 CI

仓库推送成功但流水线没有启动时，先在 GitLab 的 CI Lint 中校验配置，再检查当前分支是否匹配规则。已创建但一直等待的作业，重点对照 Runner 的状态、标签和受保护分支设置。日常仓库操作见 [Git 命令](../git.md)。

> 文中 `gitlab.example.com`、`registry.example.com`、`192.0.2.x` 为占位地址，替换为实际环境地址。

[https://docs.gitlab.com/ee/](https://docs.gitlab.com/ee/)

## 一、安装

### 1、通过docker安装

```bash
mkdir -p config logs data
```

```bash
docker run --detach \
  --hostname gitlab.example.com \
  --env GITLAB_OMNIBUS_CONFIG="external_url 'http://gitlab.example.com:30'; gitlab_rails['lfs_enabled'] = true; gitlab_rails['gitlab_shell_ssh_port'] = 22" \
  --publish 16443:443 --publish 30:30 --publish 1622:22 \
  --name gitlab \
  --restart always \
  --volume ${PWD}/config:/etc/gitlab:Z \
  --volume ${PWD}/logs:/var/log/gitlab:Z \
  --volume ${PWD}/data:/var/opt/gitlab:Z \
  --shm-size 256m \
  gitlab/gitlab-ce:16.6.2-ce.0
```

### 2、获取root密码

```bash
docker exec -it gitlab grep 'Password:' /etc/gitlab/initial_root_password
```

### 3、其他

```bash
docker exec -it gitlab editor /etc/gitlab/gitlab.rb

docker exec gitlab gitlab-ctl reconfigure

docker exec gitlab update-permissions
```

## 二、配置runner

### 1、通过虚拟机

> 安装 gitlab-runner

```bash
curl -L --output /usr/local/bin/gitlab-runner https://gitlab-runner-downloads.s3.amazonaws.com/latest/binaries/gitlab-runner-linux-amd64
```

注册交互示例（token 从 GitLab 管理界面获取）：

```text
gitlab-runner register
              
Enter the GitLab instance URL (for example, https://gitlab.com/):
http://gitlab.example.com:30/
Enter the registration token: (从gitlab管理界面获取token)
<REGISTRATION_TOKEN>
Enter a description for the runner:
[runner]: vm
Enter tags for the runner (comma-separated):
vm
Enter optional maintenance note for the runner:
Enter an executor: shell, ssh, docker+machine, instance, kubernetes, custom, docker, docker-windows, parallels, virtualbox, docker-autoscaler:
shell
Runner registered successfully. Feel free to start it, but if it's running already the config should be automatically reloaded!
Configuration (with the authentication token) was saved in "/etc/gitlab-runner/config.toml" 
```

下面的 config.toml 以 ssh executor 为例（注册时选 shell 则没有 [runners.ssh] 段）：

```bash
cat /etc/gitlab-runner/config.toml
```

```toml
concurrent = 1
check_interval = 0
shutdown_timeout = 0

[session_server]
  session_timeout = 1800

[[runners]]
  name = "vm22"
  url = "http://gitlab.example.com:30/"
  id = 4
  token = "<RUNNER_TOKEN>"
  token_obtained_at = 2023-12-15T03:23:09Z
  token_expires_at = 0001-01-01T00:00:00Z
  executor = "ssh"
  [runners.cache]
    MaxUploadedArchiveSize = 0
  [runners.ssh]
    user = "root"
    password = "<密码>"
    host = "192.0.2.20"
    port = "22"
```

### 2、runner 依赖安装

> 安装 release-cli

```bash
curl --location --output /usr/local/bin/release-cli "https://gitlab.com/api/v4/projects/gitlab-org%2Frelease-cli/packages/generic/release-cli/latest/release-cli-linux-amd64"

chmod +x /usr/local/bin/release-cli
```

> 安装 docker 环境
>
> 安装 golang 环境
>
> 安装 buildx 环境

### 3、其他配置

> gitlab 管理界面   CI/CD -> Runners -> 编辑（铅笔图标） -> Run untagged jobs （勾选）

## 三、编写 .gitlab-ci.yml

```yaml
stages:
  - build
  - upload
  - release

variables:
  PACKAGE_VERSION: ${CI_COMMIT_BRANCH}-${CI_COMMIT_SHORT_SHA}
  REGISTRY: "registry.example.com:3000"
  AMD64_TAR: "aaa-amd64.tar.gz"
  ARM64_TAR: "aaa-arm64.tar.gz"
  INSTALL: "install.sh"
  PACKAGE_REGISTRY_URL: "${CI_API_V4_URL}/projects/${CI_PROJECT_ID}/packages/generic/Release/${PACKAGE_VERSION}"

build-job:
  image: ${REGISTRY}/cicd/build-base:v1.0.1
  stage: build
  except: 
    - tags
  # rules:
  #   - if: $CI_COMMIT_TAG # Do not run this job when a tag is created manually
  #     when: never
  #   - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH # Run this job when commits are pushed or merged to the default branch
  script:
    - echo "running build-job for ${PACKAGE_VERSION}"
    - make
  artifacts:
    untracked: false
    when: on_success
    expire_in: 30 days
    paths:
      - bin/${AMD64_TAR}
      - bin/${ARM64_TAR}
      - bin/${INSTALL}

upload-job:
  stage: upload
  image: ${REGISTRY}/cicd/curl:latest
  needs:
    - job: build-job
      artifacts: true
  script:
    - echo "running upload-job for ${PACKAGE_VERSION}"
    - |
      curl --header "JOB-TOKEN: ${CI_JOB_TOKEN}" --upload-file bin/${AMD64_TAR} "${PACKAGE_REGISTRY_URL}/${AMD64_TAR}"
      curl --header "JOB-TOKEN: ${CI_JOB_TOKEN}" --upload-file bin/${ARM64_TAR} "${PACKAGE_REGISTRY_URL}/${ARM64_TAR}"
      curl --header "JOB-TOKEN: ${CI_JOB_TOKEN}" --upload-file bin/install.sh "${PACKAGE_REGISTRY_URL}/${INSTALL}"
    - echo ${PACKAGE_REGISTRY_URL}/${AMD64_TAR}
    - echo ${PACKAGE_REGISTRY_URL}/${ARM64_TAR}
    - echo ${PACKAGE_REGISTRY_URL}/${INSTALL}

release-job:
  stage: release
  image: ${REGISTRY}/cicd/release-cli:latest
  needs:
    - job: upload-job
  script:
    - echo "running release-job for ${PACKAGE_VERSION}"
  release:
    name: ${PACKAGE_VERSION}
    tag_name: ${PACKAGE_VERSION}
    description:  ${PACKAGE_VERSION}
    assets:
      links:
        - name: ${AMD64_TAR}
          url: "${PACKAGE_REGISTRY_URL}/${AMD64_TAR}"
          filepath: "/${AMD64_TAR}"
          link_type: package
        - name: ${ARM64_TAR}
          url: "${PACKAGE_REGISTRY_URL}/${ARM64_TAR}"
          filepath: "/${ARM64_TAR}"
          link_type: package
        - name: ${INSTALL}
          url: "${PACKAGE_REGISTRY_URL}/${INSTALL}"
          filepath: "/${INSTALL}"
          link_type: package
```

## 四、按 ID 清理 GitLab 流水线

删除流水线会同时移除关联的作业、日志和产物。先在项目页核对 ID 并保存需要的产物。下面的脚本默认只查看目标流水线，只有显式确认同一个 ID 才会删除。通过受保护的环境变量注入 `GITLAB_TOKEN`，不要将令牌写进文件或终端历史。

```bash
#!/usr/bin/env bash
set -euo pipefail
: "${GITLAB_TOKEN:?请先配置 GitLab 令牌}"
: "${GITLAB_INSTANCE:?请设置受信任的 GitLab HTTPS 地址}"
: "${PROJECT_ID:?请设置项目数字 ID}"
: "${PIPELINE_ID:?请设置流水线数字 ID}"
[[ $GITLAB_INSTANCE == https://* && $PROJECT_ID =~ ^[0-9]+$ && $PIPELINE_ID =~ ^[0-9]+$ ]] || exit 1

url="${GITLAB_INSTANCE%/}/api/v4/projects/$PROJECT_ID/pipelines/$PIPELINE_ID"
request() {
    printf 'PRIVATE-TOKEN: %s\n' "$GITLAB_TOKEN" | curl -fsS --header @- "$@" "$url"
}
request | jq '{id, ref, status, web_url}'
if [[ ${CONFIRM_DELETE:-} == "$PIPELINE_ID" ]]; then
    request --request DELETE
fi
```

[GitLab Pipelines API](https://docs.gitlab.com/api/pipelines/)

## 五、FAQ

### 1、”\ No newline at end of file“

```text
vim

:set binary noeol
```
