# gb-blog

## 如何发布与更新日志

### 1. 新建或编辑日志

在 `src/content/posts/` 目录下新建或修改 `.md` / `.mdx` 文件（例如 `src/content/posts/2026/my-post.md`）。

- 子目录名称会成为文章 URL 的一部分（如 `src/content/posts/2026/hello.md` 对应 `/posts/2026/hello`）。
- 以下划线 `_` 开头的目录仅用于分类整理，不会出现在 URL 中；以 `_` 开头的文件不会被加载为文章。

### 2. Frontmatter 格式

文件顶部需要包含 YAML 格式的 Frontmatter，`title`、`description`、`pubDatetime` 为必填项：

```markdown
---
title: 文章标题
pubDatetime: 2026-11-30T17:00:00+08:00
description: "文章摘要或简短描述"
tags:
  - 标签1
  - 标签2
draft: false
featured: false
---

正文内容……
```

常用字段说明：
- `title`: 文章标题（必填）
- `pubDatetime`: 发布时间，ISO 8601 格式（必填）
- `description`: 文章摘要（必填）
- `modDatetime`: 修改时间，ISO 8601 格式（更新已有日志时可添加）
- `tags`: 标签列表，默认为 `["others"]`
- `draft`: 设为 `true` 时作为草稿不会发布，默认 `false`
- `featured`: 设为 `true` 时在首页精选区显示，默认 `false`

### 3. 本地预览与构建检查

```bash
# 安装依赖（首次）
pnpm install

# 启动本地开发服务器预览（http://localhost:4321）
pnpm dev

# 构建与类型检查
pnpm build
```

### 4. 发布上线

将改动提交并推送到 `main` 分支，GitHub Actions（`.github/workflows/deploy.yml`）会自动构建并部署到 GitHub Pages：

```bash
git add src/content/posts/
git commit -m "docs: update posts"
git push origin main
```
