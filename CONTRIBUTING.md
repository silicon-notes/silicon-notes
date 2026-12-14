# 硅基笔记维护指南

## 用手机更新文章

1. 在私人笔记中复制 [Markdown 模板](templates/article.md) 并写完稿件。仓库公开，提交的文件和历史记录都可能被阅读。即使 `draft: true` 也只会阻止网站收录。不要提交敏感材料、未脱敏图片或私人草稿。
2. 为文章选一个长期使用的英文短名，例如 `compare-long-documents`。用小写字母、数字和单个连字符，发布后保持不变。填写实际日期、标题、摘要和标签。
3. 设置一个栏目。四个产品对应 `chatgpt`、`claude`、`gemini`、`codex`。行业动态、模型测评、工具指南依次对应 `news`、`reviews`、`tools`。
4. 在 GitHub 网页的 main 分支，把可公开的图片放进 [assets/images](assets/images/)，正文写成 `![图示说明](images/example.webp)`。用二、三级标题生成目录。站内链接从根目录起写，例如 `[关于](/about/)`。
5. 核对事实、测试环境、来源和限制后，将 `draft` 设为 `false`，在 [content](content/) 中新建同短名的 .md 文件。可先提交到分支，在合并前审阅。严禁上传密钥、私人对话、支付数据和客户信息。
6. 按下方发布步骤更新站点。打开文章页，核对图片、目录、标签和复制链接，再用搜索查一句正文。已有笔记在原文件中修改，保留 slug。

## 构建和验收

使用 Node.js 24。在仓库根目录执行以下命令。

```sh
npm ci --ignore-scripts
npm test
npm run preview
```

预览使用 Python 3，仅监听本机 8080 端口。正式发布需保留项目子路径。

```sh
SITE_URL=https://silicon-notes.github.io/silicon-notes GITHUB_REPOSITORY=silicon-notes/silicon-notes npm run build
```

输出位于 `dist/`，包含首页、栏目、标签、关于、文章、404、搜索索引与站点地图。导航和页面模板位于 `src/build.mjs`，样式与交互在 `assets/`。四个产品图标来自 @lobehub/icons-static-svg 1.107.0。

## 发布与回退

main 保留源码。首次发布已使用 gh-pages 根目录托管构建结果。仅发布构建目录中的文件，包含隐藏文件 .nojekyll。不要将模板、依赖和测试稿放入发布分支。

发布后查看 [Actions](https://github.com/silicon-notes/silicon-notes/actions) 的部署记录，核实目标提交与 deploy 结果。随后访问[首页](https://silicon-notes.github.io/silicon-notes/)，检查栏目、搜索、主题和文章直链。若出现异常，撤销引起问题的源码提交，从上个通过验收的版本重新构建并发布。保留 Git 历史，不强推。

## 自动发布

合并到 main 后，Silicon Notes Pages 工作流先运行测试，再生成静态文件。发布作业把构建结果同步到 gh-pages，向 GitHub 请求构建，并对比线上 version.txt 与源码提交号。自动化不会强制覆盖发生冲突的提交。如果测试失败，检查失败步骤和对应的 Markdown 文件，修改后重新提交。更新发布分支后如需重新构建，可在 Actions 中选择 Silicon Notes Pages，点击 Run workflow 并选择 main。
