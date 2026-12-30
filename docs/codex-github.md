# 在 Codex 默认云环境中创建项目并保存到 GitHub

Codex 在云端工作区创建和测试文件。将改动提交并推送到 [xiang55555/-](https://github.com/xiang55555/-) 后，其他工作区也可以从 GitHub 取回这些文件。对话内容不会随 Git 提交自动上传。

## 直接让 Codex 创建项目

在新对话中指定仓库、项目目录、功能和验收方式。例如：

> 请在 GitHub 仓库 xiang55555/- 的 projects/hello/ 目录中创建一个中文网页。点击按钮后显示“你好，世界！”。请验证按钮功能，只提交这个目录的文件，推送到 main，并返回提交链接。

把示例中的目录和功能换成实际需求即可。继续开发时，指定同一个仓库和目录。

## 用终端操作

如果当前工作区还没有这个仓库，先运行以下命令。若已有本地副本，直接进入仓库目录。

```sh
git clone https://github.com/xiang55555/-.git xiang55555-project
cd xiang55555-project
```

在仓库根目录创建新项目。以下示例假设 `projects/hello` 尚不存在。

```sh
mkdir -p projects/hello
printf '# Hello\n' > projects/hello/README.md
git add -- projects/hello/README.md
git diff --cached -- projects/hello/README.md
```

这个仓库是公开的。确认差异中没有密钥、个人信息或其他不宜公开的内容，再提交并推送。

```sh
git commit --only -m "创建 Hello 项目" -- projects/hello/README.md
git push origin main
```

在 [main 分支](https://github.com/xiang55555/-/tree/main) 查看新目录和最新提交。后续修改仍需提交并推送。
