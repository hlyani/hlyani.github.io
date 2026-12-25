# GitHub Pages 发布与排查

## 本站的发布方式

源码在 `source`，发布分支为 `master`。Pages 来源设置为 `master` 的根目录。使用现有的仓库密钥 `hlyani` 授权写入发布分支，密钥值不要写入文档和日志。

1. 在本地按 [HonKit 构建步骤](gitbook.md) 生成 `_book/`。检查首页、搜索以及至少一个二级目录内的图片。
2. 拉取请求只做检查和构建。推送到 `source` 后，工作流将通过检查的静态站点同步到 `master`。
3. 发布后检查 [站点首页](https://hlyani.github.io/) 和 [Actions 记录](https://github.com/hlyani/hlyani.github.io/actions)。发布失败时先看构建日志，再核对分支、Pages 来源和仓库授权。

## 常见问题

- **页面无法打开**。确认 `SUMMARY.md` 中的相对路径和大小写与磁盘一致。改名时保留旧入口或添加兼容页。
- **页面更新但搜索仍旧**。检查生成的 `search_plus_index.json` 是否包含对应页面，再排除浏览器缓存。
- **需要回退**。在源码分支撤销有问题的变更，重新生成并发布。凭据泄露时先在签发方撤销，避免重新发布带有旧凭据的版本。

## 用户站点和项目站点

名为 `用户名.github.io` 的仓库通常位于站点根目录。项目站点通常位于 `https://用户名.github.io/仓库名/`，因此内部链接采用相对路径。

[GitHub Pages 发布来源配置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
