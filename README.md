# gb-blog

这里收录 App、前端和后端的工程实践。准备搭建新工程时，先按下方清单确定第一版的交付范围。维护本博客时，可直接跳到[博客项目初始化](#博客项目初始化)或[新建与更新文章](#新建与更新文章)。

## 新建项目规范

新建项目的第一项验收是让另一位开发者从空目录开始，仅凭仓库内的说明就能启动项目、完成一次核心操作，并验证结果。

### 1. 明确项目边界

在新仓库的 README 开头写明目标用户、首个可用功能、负责人和依赖的外部服务。选一个能贯穿开发、测试和发布的操作，写出成功结果与失败后的恢复方式。

例如，设备改名成功后，App 和管理后台都能读到新名称。如果另一端已修改名称，后提交的一端应保留用户输入，提示刷新后重试。

### 2. 建立仓库与开发环境

| 要做的事           | 怎样验收                                                                                          |
| ------------------ | ------------------------------------------------------------------------------------------------- |
| 确定目录和模块职责 | 能指出应用入口、业务规则、共享能力和基础设施分别放在哪里。跨模块调用有明确的公开入口，依赖无环。  |
| 固定工具链和依赖   | README 列出运行时、包管理器版本和安装命令。提交依赖清单与锁文件，在干净的代码副本中能重复安装。   |
| 分离环境配置       | 提供带占位值的配置示例，说明必填项和获取方式。真实凭据不入库，启动时能辨认当前连接的环境。        |
| 约定协作方式       | 写明默认分支、提交和评审流程。使用 AI 协作时，在 `AGENTS.md` 中说明修改范围、验证命令和文档入口。 |
| 对齐跨端接口       | 涉及多端时，指定契约维护人和版本，准备成功、校验失败、权限不足及并发冲突的请求与响应样本。        |

### 3. 完成首次交付

- [ ] **本地自检**。在新仓库的 README 中按执行顺序列出安装、配置、启动、测试和构建命令，附上访问入口与预期结果。
- [ ] **自动检查**。让 CI 在干净环境里执行与本地一致的格式、静态分析、测试和构建检查。任一步失败时能从日志定位原因。
- [ ] **功能验收**。用第一步选定的操作验证成功和失败路径。跨端项目还要核对各端读取的结果是否一致。
- [ ] **发布与恢复**。记录发布分支、目标环境、产物对应的提交和上线后的检查方式。明确什么情况下停止发布、由谁恢复到哪个版本。

详细设计见[通用项目规范](./src/content/posts/architecture/05.%20project-guidelines.md)。按项目类型查阅 [App 项目规范](./src/content/posts/architecture/06.%20app-project-guidelines.md)、[前端项目规范](./src/content/posts/architecture/07.%20frontend-project-guidelines.md)和[后端项目规范](./src/content/posts/architecture/08.%20backend-project-guidelines.md)。涉及 HTTP 接口时，参照 [RESTful API 规范](./src/content/posts/protocol/01.%20restful-api-guidelines.md)。

## 博客项目初始化

本博客基于 Astro 和 AstroPaper。建议使用与 [CI](./.github/workflows/ci.yml) 一致的 Node.js 24 和 pnpm 11.3.0。已配置 GitHub SSH 的开发者可运行以下命令。

```bash
git clone git@github.com:Grandboy1024/grandboy1024.github.io.git gb-blog
cd gb-blog
pnpm install --frozen-lockfile
pnpm dev
```

打开 [本地首页](http://localhost:4321/)，确认能看到最新文章。从 [Series](http://localhost:4321/series/) 打开 MVVM 第一篇，点击下一篇应进入 View 篇。如果端口已被占用，以终端显示的地址为准。

如果用此仓库搭建新的博客，首次推送前用 `git remote -v` 核对目标仓库，在 [astro-paper.config.ts](./astro-paper.config.ts) 中更新站点地址、标题、作者、时区、社交链接和文章编辑地址。将[部署工作流](./.github/workflows/deploy.yml)的触发分支与新仓库的发布分支对齐。

## 新建与更新文章

### 1. 选择分类与系列

在 `src/content/posts/` 下按「分类 → 系列 → 文章」组织内容。一级目录确定分类，Frontmatter 中的 `series` 确定系列，`order` 确定系列内的阅读顺序。写作前先阅读 [AGENTS.md](./AGENTS.md)。

```text
src/content/posts/
├── architecture/
│   ├── 01. app-mvvm.md              MVVM · 第 1 篇
│   ├── 02. app-mvvm-view.md         MVVM · 第 2 篇
│   └── 05. project-guidelines.md    项目规范 · 第 1 篇
└── protocol/
    └── 01. restful-api-guidelines.md   协议规范 · 第 1 篇
```

- **新建分类**。创建小写英文目录。若需要中文分类名，在 [series.astro](./src/pages/series.astro) 的 `labels` 中添加映射，否则目录页显示原目录名。
- **新建系列**。在分类下创建 `.md` 或 `.mdx` 文件，填写新系列名和 `order: 1`。后续文章沿用相同的系列名，按阅读顺序编号。
- **新增独立文章**。省略 `series` 和 `order`。文章会出现在文章列表中，不进入系列目录。

文件名采用 `两位序号. 英文短名.md`，同一分类内按文件顺序编号。文件序号仅用于编辑器排序，调整阅读顺序时只需改 `order`。例如 `architecture/05. project-guidelines.md` 是「项目规范」系列的第一篇，填写 `order: 1`，访问路径为 `/posts/architecture/project-guidelines/`。

发布后尽量保留分类路径和英文短名，以免已有链接失效。以下划线 `_` 开头的目录仅用于整理，不进入 URL。以下划线开头的文件不会加载为文章。

### 2. Frontmatter 格式

文件顶部需要包含 YAML 格式的 Frontmatter，`title`、`description`、`pubDatetime` 为必填项。以下示例对应 MVVM 系列的第一篇。

```markdown
---
title: "理解 App 中的 MVVM 架构"
series: "MVVM"
order: 1
pubDatetime: 2026-09-01T22:30:00+08:00
description: "从登录页理解 MVVM 的职责划分、状态流转与测试方法。"
tags:
  - architecture
  - mvvm
draft: false
featured: false
---

正文内容……
```

| 字段              | 填写规则                                                                |
| ----------------- | ----------------------------------------------------------------------- |
| `title`           | 必填。只写标题正文，系列文章自动添加「一、」「二、」等中文序号。        |
| `series`、`order` | 成对填写或同时省略。同一分类的同一系列从 1 开始，序号为不重复的正整数。 |
| `pubDatetime`     | 必填。使用带时区的 ISO 8601 时间。                                      |
| `description`     | 必填。用一两句话概括文章解决的问题。                                    |
| `modDatetime`     | 更新已有文章时可填写修改时间，保留原发布时间。                          |
| `tags`            | 标签列表，默认为 `["others"]`。                                         |
| `draft`           | 设为 `true` 时隐藏文章，默认为 `false`。                                |
| `featured`        | 设为 `true` 时在首页精选区显示，默认为 `false`。                        |

首页按发布时间倒序展示。文章列表和标签页默认按阅读顺序排列，独立文章放在最后。上下篇导航只在同一分类的同一系列内跳转。

### 3. 发布前检查

在项目根目录执行与 CI 一致的检查。若开发服务器仍在运行，可另开终端。

```bash
pnpm lint
pnpm format:check
pnpm build
pnpm preview
```

打开 `pnpm preview` 输出的地址，核对首页、系列目录、上下篇导航和文章内的图片及链接。用文章标题在搜索页检索，确认能打开正确的页面。如果文章缺失，检查 `draft` 和 `pubDatetime`。生产构建会按文章或站点时区排除发布日期晚于构建当天的文章。

### 4. 发布上线

博客使用 [Grandboy1024/grandboy1024.github.io](https://github.com/Grandboy1024/grandboy1024.github.io) 的 GitHub Pages，访问地址为 [https://grandboy1024.github.io/](https://grandboy1024.github.io/)。Git 远程地址为 `git@github.com:Grandboy1024/grandboy1024.github.io.git`。

首次部署时，在仓库的 **Settings → Pages → Build and deployment → Source** 中选择 **GitHub Actions**。如果 `github-pages` 环境限制了部署分支，请在 **Settings → Environments → github-pages** 确认已允许 `main`。如果之前已推送过代码，可在 **Actions → Deploy to GitHub Pages → Run workflow** 选择 `main` 手动运行一次。

站点地址由 `astro-paper.config.ts` 的 `site.url` 配置。博客部署在根路径，文章中的站内链接、图片和演示直接使用 `/posts/...`、`/images/...` 和 `/demos/...`。

推送到 `main` 分支后，GitHub Actions 会自动构建并部署到 GitHub Pages。以下命令适用于仅修改文章的情况。如果还新增了图片、演示或分类映射，请将相应文件一起加入提交。

```bash
git add src/content/posts/
git commit -m "docs: update posts"
git push origin main
```
