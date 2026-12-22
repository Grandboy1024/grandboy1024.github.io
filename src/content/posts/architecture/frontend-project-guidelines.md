---
title: "前端项目规范：从零搭建 React 管理后台"
pubDatetime: 2026-12-21T19:00:38+08:00
description: "从空工程搭建 React 管理后台，按业务领域组织页面、接口和测试，划分 URL、组件、TanStack Query 与 Zustand 的状态边界。用两个人同时修改设备名称的场景，验证缓存、并发冲突和发布流程。"
tags:
  - architecture
  - frontend
  - react
  - typescript
  - vite
---

**从零搭建一个 React 管理后台，怎样让第一个页面的组织方式也适用于后面的几十个页面？**

第一个列表页只需要请求数据、渲染表格。加上筛选、分页和编辑以后，刷新浏览器要保留筛选条件，关闭编辑窗口要丢弃草稿，保存成功又要让列表和详情同时更新。这三件事的区别，决定了状态该放在哪里。

[《通用项目规范》](/posts/architecture/project-guidelines/)约定跨端依赖、契约维护与联合发布流程。本文沿用[《App 项目规范》](/posts/architecture/app-project-guidelines/)的阅读顺序，面向负责搭建和维护 Web 管理后台的开发者。前八部分约定工程怎么组织、开发和交付，第九部分用一个完整功能检验这些约定。

## 第一部分 项目整体结构

先看仓库全貌。开发一个功能时，沿图找到源码、验证和发布的位置。接手已有工程时，可以从遇到的问题直接进入对应部分。

```mermaid
flowchart LR
    A["项目全貌"] --> B["源码架构"] --> C["工程基建"]
    C --> D["开发规范"] --> E["质量保障"] --> F["团队协作"]
    F --> G["AI 协作"] --> H["构建发布"] --> I["联调实践"]
```

### 1. 项目完整目录结构

`src/` 里的文件随应用一起开发和构建。根目录还要让新成员知道怎样安装依赖、验证改动、把同一份构建产物交给部署环境。下图列出目标结构，带删除线的内容按实际采用的工具配置。

<pre class="astro-code" data-language="text" style="color:var(--foreground);background:var(--background);overflow-x:auto"><code>web-admin/
├── index.html                   单页应用入口
├── public/                      原样发布的静态文件
├── src/
│   ├── main.tsx                 挂载 React 根节点
│   ├── App.tsx                  组合全局上下文与路由
│   ├── app/                     应用层
│   │   ├── bootstrap/           初始化配置、日志和全局服务
│   │   ├── providers/           查询客户端、主题与语言
│   │   ├── routing/             业务路径、路由表与守卫
│   │   ├── layouts/             主布局、认证布局与导航菜单
│   │   └── config/              菜单项及应用级配置
│   ├── features/                业务层，按用户功能划分模块
│   │   ├── auth/                认证与会话
│   │   ├── users/               用户管理
│   │   ├── products/            产品管理
│   │   ├── orders/              订单处理
│   │   ├── devices/             设备管理
│   │   └── ota/                 固件升级
│   ├── design-system/           设计系统
│   │   ├── tokens/              颜色、字号与间距
│   │   ├── themes/              主题映射
│   │   ├── components/          通用控件
│   │   ├── layouts/             表单、列表等布局模板
│   │   └── resources/           通用图标、图片与字体
│   ├── <s>navigation/</s>              通用导航、历史记录与返回行为
│   ├── services/                跨模块使用的应用服务
│   │   ├── i18n/                翻译、日期和数值格式
│   │   ├── notification/        消息通知
│   │   ├── <s>analytics/</s>           行为统计
│   │   └── <s>upload/</s>              文件上传
│   ├── infrastructure/          基础设施层
│   │   ├── config/              环境配置读取与校验
│   │   ├── http/                HTTP 客户端、拦截器和传输错误
│   │   ├── storage/             浏览器存储
│   │   ├── logging/             日志与脱敏
│   │   ├── errors/              通用异常与渲染错误边界
│   │   └── monitoring/          性能与异常上报
│   └── tests/                   测试初始化、请求模拟和样本
├── e2e/                         浏览器端到端测试
├── Docs/                        架构、开发、接口及交付文档
├── <s>.github/</s>                     工作流、评审模板与 Copilot 指令
├── AGENTS.md                    项目约束与验证命令
├── <s>CLAUDE.md</s>                    Claude Code 入口
├── <s>GEMINI.md</s>                    Gemini CLI 入口
├── <s>.cursor/rules/</s>               按目录生效的 Cursor 规则
├── .env.example                 公开配置模板
├── .env.development             开发环境公开值
├── .env.production              生产构建公开值
├── package.json                 工具链版本、依赖与脚本
├── pnpm-lock.yaml               依赖锁文件
├── tsconfig.json                TypeScript 严格检查
├── vite.config.ts               开发代理、路径别名与构建配置
├── vitest.config.ts             测试环境与初始化脚本
├── playwright.config.ts         浏览器、服务地址与测试产物
├── eslint.config.js             代码规则与导入限制
├── .prettierrc.json             格式化配置
├── .editorconfig                编辑器基础约定
├── .gitignore                   忽略依赖、产物和本地配置
├── <s>Dockerfile</s>                   构建与静态资源镜像
├── <s>docker-compose.yml</s>           本地联调服务
├── <s>nginx.conf</s>                   静态缓存、路由回退与反向代理
├── README.md                    快速启动
├── CONTRIBUTING.md              贡献与评审流程
└── CHANGELOG.md                 版本变化</code></pre>

第一次添加页面时，先在 `src/features/` 里找到它所属的功能模块。只有注册访问路径、引入全局上下文或新增共享能力时，才需要改动模块外的文件。

## 第二部分 源码架构与模块设计

### 2. 四个逻辑层怎样对应源码目录？

前端与 App 都围绕用户能完成的操作组织代码。管理后台以 `src/` 为源码根目录，按业务领域在 `features/` 下划分功能模块，把多个功能共用的设计系统、导航和服务分别放在同级目录。下图从上到下展示四层职责，图中目录都直接位于 `src/` 下。

![前端应用层 app，业务层 features，共享能力层 design-system、navigation 和 services，基础设施层 infrastructure](../../../assets/images/frontend-project-layers.svg)

| 逻辑层 | 对应目录或文件 | 负责什么 |
| --- | --- | --- |
| 应用层<br>Application Layer | `app/`、`main.tsx`、`App.tsx` | 挂载应用，组装全局依赖，注册业务路由和布局 |
| 业务层<br>Business Layer | `features/` | 按功能组织页面、状态、接口和校验规则 |
| 共享能力层<br>Shared Capabilities Layer | `design-system/`、`navigation/`、`services/` | 提供可独立复用的界面、导航操作和应用服务 |
| 基础设施层<br>Infrastructure Layer | `infrastructure/` | 提供配置、网络、存储、日志、异常处理和监控 |

**上层可以按需依赖下层，下层不能反向依赖上层。** 应用层组装其余三层。业务模块可以使用设计系统，也可以通过自己的接口函数直接调用 HTTP 客户端。共享能力层可以使用基础设施，基础设施不引用其他三层。

例如，HTTP 客户端需要当前会话的信息时，由应用层注入读取函数。网络代码只调用这个函数，无需导入认证模块，也能在测试中替换会话来源。

### 3. 一个功能模块内部怎样协作？

#### 3.1 标准功能模块怎样组织？

同一功能的页面、请求、校验和测试就近维护。下面列出模块可能用到的位置，只有一个页面时可以先从页面和接口函数开始。

```text
src/features/<feature>/
├── index.ts        公开页面、操作和必要类型
├── pages/          读取路由参数、组织页面及交互
├── components/     模块内共用的表格、表单和对话框
├── hooks/          查询、提交、缓存更新与页面行为
├── api/            定义方法、路径、参数和结果
├── schemas/        运行时校验、输入与输出转换
├── types/          无法从契约直接推导的业务类型
├── stores/         多处共享的客户端状态，按需建立
└── resources/      模块文案、图片与其他业务资源
```

读图时沿实线看一次查询经过的模块。虚线标出 Hook 和接口函数各自需要的协作者。

```mermaid
flowchart LR
    P["页面"] --> H["业务 Hook"] --> A["接口函数"] --> C["HTTP 客户端"]
    H -.-> Q["查询缓存"]
    A -.-> S["数据契约"]
```

页面关心用户看见什么，Hook 决定何时查询和何时刷新。接口函数用 Schema 校验外部数据，HTTP 客户端负责传输。页面不直接调用 Axios，也不解析通用错误正文。

其他模块通过 `index.ts` 使用公开能力。模块内部直接引用具体文件，避免经自己的出口绕回入口。两个模块只需要在同一页面展示时，由应用层组合各自的公开组件。

#### 3.2 什么时候需要细分模块？

当一个模块有多个独立页面时，可以让 `pages/<页面名>/` 就近保存该页面独有的组件、Hook 和测试。两个页面共享的查询键、接口契约和编辑规则继续由模块统一维护。只有多个入口都需要执行相同的复杂判断时，才把判断提取为模块内独立可测试的业务函数。

页面拆分后，外部调用仍然只经过模块的 `index.ts`。先用目录和导入规则隔离实现，等到确实需要独立构建、版本管理或跨项目复用时，再将稳定的模块提取为包。

### 4. 怎样判断共享能力的归属？

同一模块的多个页面共用一个表单，先放在模块的 `components/`。第二个模块也要使用时，检查能否去掉业务字段、权限判断和请求，再按职责选择位置。

| 需要复用的代码 | 放置位置 | 接口边界 |
| --- | --- | --- |
| 表格、空态、确认窗口 | `design-system/components/` | 接收列定义、内容和回调 |
| 表单、列表等通用模板 | `design-system/layouts/` | 提供内容槽位，不读取业务菜单或权限 |
| 统一返回、历史记录和导航 Hook | `navigation/` | 处理导航动作，具体目的地由应用层注册 |
| 日期显示和数值格式化 | `services/i18n/` | 显式接收值、语言和时区 |
| 通知、统计、上传 | `services/` 下对应的服务 | 封装可复用的操作，通过基础设施发送或存储数据 |
| 请求传输、浏览器存储和异常上报 | `infrastructure/` 下对应的目录 | 只处理技术机制，不解释业务状态 |
| 判断当前记录能否操作 | 所属功能模块 | 由业务策略解释数据和权限 |

提取完组件后，尝试只传入样本数据和空回调进行渲染。若还得启动某个业务 Store 或发出真实请求，继续把这部分依赖留在业务层。

## 第三部分 工程基建

### 5. 怎样用同一份代码启动工程？

工程基建解决开发者和持续集成环境如何重复安装、检查和构建。运行中的应用通过 `infrastructure/` 获得配置、日志和网络能力。

先准备团队选定的 Node.js 和 pnpm 版本，用 Vite 的 React TypeScript 模板创建工程。以下命令只在首次建仓时执行。

```bash
pnpm create vite web-admin --template react-ts
cd web-admin
pnpm install
pnpm dev
```

确认基础页面能运行后，在 `package.json` 记录运行时和包管理器版本，提交 `pnpm-lock.yaml`。按第 17 章的选型核对模板生成的依赖，配置 TypeScript 严格检查、路径别名和验证脚本。若拆成多个 TypeScript 项目，检查脚本要覆盖应用、测试和构建配置。

新成员在已经初始化的仓库中按以下顺序操作。`.env.local` 只在需要覆盖本机配置时创建，已有文件先核对差异。

```bash
pnpm install --frozen-lockfile
pnpm dev
```

验收时打开终端输出的地址，刷新一个子路由，确认页面仍能加载。再检查请求实际去往的环境。首页能打开只能证明静态资源可用。

### 6. 环境、入口和全局依赖怎样组装？

`infrastructure/config/env.ts` 集中读取 `import.meta.env`，用 Zod 校验接口基地址、环境名和构建版本。开发代理与生产反向代理对外提供相同的 API 路径。缺少目标地址或地址不在允许范围时，阻止启动并指出配置项，避免开发请求误入生产。

[Vite 的环境变量说明](https://vite.dev/guide/env-and-mode)解释了哪些值会进入客户端产物。`VITE_*` 只存公开配置。签名密钥、数据库凭据和监控服务的管理令牌都留在受控服务端。

```mermaid
flowchart LR
    A["校验配置"] --> B["初始化日志与语言"] --> C["创建查询客户端"]
    C --> D["挂载 Providers"] --> E["恢复会话"] --> F["匹配业务路由"]
```

`main.tsx` 调用 `app/bootstrap/` 的初始化函数并挂载 `App.tsx`。`app/providers/AppProviders.tsx` 组合 Query、主题与国际化上下文。每个应用实例复用一个 QueryClient，每个测试独立创建。会话还在恢复时保留加载状态，避免受保护页面先跳登录又跳回来。

## 第四部分 代码开发规范

### 7. 状态应该由谁持有？

先判断谁能修改这份数据、刷新页面后是否需要恢复、离开当前记录后谁还要使用它。每份数据只保留一个权威来源，展示值尽量从已有状态计算。

| 数据 | 归属 | 更新与释放 |
| --- | --- | --- |
| 页码、排序、已应用的筛选条件 | URL 查询参数 | 刷新、后退和复制链接时恢复 |
| 输入中尚未提交的文本、弹窗开关 | 组件或表单 | 取消编辑、切换记录时清理 |
| 服务端列表、详情、当前用户资料 | TanStack Query | 按查询键读取，按业务变化更新或失效 |
| 跨页面的主题偏好、侧栏折叠状态 | Zustand | 按用户范围保存，切换账号时隔离 |
| 已选数量、按钮可用性 | 由当前数据计算 | 随输入变化重新计算，无需单独同步 |

#### 7.1 查询键怎样避免取错数据？

[查询键](https://tanstack.com/query/v5/docs/framework/react/guides/query-keys)标识一份可以复用的查询结果。用模块内的键工厂统一生成，列表与详情分开，所有会改变结果的条件都要进入键。下面用伪代码表示。

```text
列表键 = [模块名, 会话范围, "list", 规范化后的筛选条件, 页码, 每页条数, 排序]
详情键 = [模块名, 会话范围, "detail", 资源 ID]
```

会话范围使用非敏感的用户或租户标识。结果随语言变化时加入语言。表单输入先留在本地，搜索停顿 300 毫秒再更新 URL，并把页码重置为 1。分页器、查询参数和查询键都读取这份规范化后的 URL 状态。

把查询函数收到的 [AbortSignal](https://tanstack.com/query/v5/docs/framework/react/guides/query-cancellation) 传到 Axios。旧查询即使晚返回，也只能更新自己的键。退出登录时取消在途请求并清除该会话的私有缓存，旧会话的提交回调不得写入新会话。

#### 7.2 为什么编辑时还需要一份草稿？

缓存表示已确认的数据，草稿表示用户准备提交的改动。打开编辑器时同时保存原值与对应版本，后台刷新可以更新只读内容，不能把用户正在输入的字段或草稿基准版本悄悄替换掉。

提交期间禁用重复操作。保存成功后，先取消可能写回旧值的详情查询，再用服务端确认的结果更新详情，按当前会话和模块使相关列表失效。修改影响筛选、排序或总数时，让列表重新查询。取消编辑只销毁草稿，保存失败保留输入。

### 8. 页面、路由和权限怎样配合？

业务路径模板和生成函数集中在 `app/routing/paths.ts`，同目录的 `index.tsx` 注册路由，`guards.tsx` 判断当前页面能否进入。菜单和页面跳转使用同一组路径定义。应用层把跳转回调传给功能模块，模块只需提供目标记录的标识。路由参数和查询字符串进入业务逻辑前先校验。

React Router 已经满足需要时，保留 `app/routing/` 即可。多个模块需要一致的返回行为时，再在 `navigation/router/` 封装导航操作、`navigation/history/` 管理历史记录、`navigation/hooks/` 提供可复用的 Hook。

| 用户所处的状态 | 页面行为 |
| --- | --- |
| 会话未恢复 | 显示加载状态，暂停受保护查询 |
| 尚未登录 | 引导登录，登录后只恢复通过校验的站内路径 |
| 已登录但无权限 | 显示无权限提示，提供可访问的入口 |
| 有权限但记录已删除 | 提示记录不存在，允许返回原列表 |

路由守卫、菜单和按钮共同改善操作体验。服务端仍需对每次请求校验操作权限和具体资源的访问范围，详见 [OWASP 授权检查建议](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)。

### 9. HTTP 客户端怎样执行接口契约？

#### 9.1 请求从哪里发出？

前后端以[《RESTful API 规范》](/posts/protocol/restful-api-guidelines/)为准。路径用 `/api/v1/` 和短横线分词，查询参数与 JSON 字段用小驼峰。ID 和最小货币单位金额用字符串，时间点用带毫秒的 UTC 字符串。`PATCH` 只提交改动字段，省略表示不修改，显式传 `null` 只用于允许清空的字段。

本例采用同源的服务端代理（BFF）为管理后台签名。它先校验 Web 会话和允许的操作，再按接口约定向后端发送签名请求。浏览器提交业务参数和资源条件，代理负责受保护接口的 Bearer 凭据、请求摘要、签名及客户端标识。代理只开放登记的目标与方法。联调前在接口文档确认 Web 端的版本、系统和设备标识取值。

```mermaid
flowchart LR
    P["业务接口函数"] --> C["Axios 客户端"] --> B["同源服务端代理"]
    B --> A["签名 REST 接口"]
```

代理必须透传 HTTP 状态、资源正文、`ETag`、`If-Match` 和幂等键。一次业务创建重试沿用同一 `Idempotency-Key` 和相同正文，每次实际出站重新生成时间戳、随机值与签名。网络超时不代表写入失败，未约定安全重试的写操作先查询结果。

#### 9.2 收到响应后怎样交给页面？

`infrastructure/http/client.ts` 保留状态码与业务需要的响应头。`features/<feature>/api/` 再按该接口的 Zod Schema 从 `unknown` 校验结果，使用推导类型，禁止用 `any` 或类型断言掩盖缺失字段。

| 结果 | 客户端与模块的处理 |
| --- | --- |
| `200`、`201` | 直接读取资源或分页对象，详情同时保存原始 `ETag` |
| `202` | 显示已受理，按接口约定查询任务进度 |
| `204` | 操作成功，跳过正文校验，按需重新查询 |
| `304` | 仅复用本次条件请求对应的缓存，显式处理 Axios 的非 2xx 分支 |
| `400`、`422` | 读取错误的 `code`、`message` 和可选 `details`，将可定位的问题标到字段旁 |
| `401`、`403` | 区分身份失效和权限不足，权限不足时不反复刷新凭据 |
| `412`、`428` | 区分版本过期和缺少条件，保留草稿，重新获取详情 |
| 超时、`5xx`、格式错误 | 分别记录请求失败、服务异常和契约不一致，提供合适的恢复操作 |

确认令牌过期后，负责凭据的一端在同一会话内只发起一次刷新。等待中的请求确认会话仍有效且允许重放后，最多重发一次。取消查询不弹错误提示，客户端、Hook 和页面也不应为同一次错误各弹一次消息。

#### 9.3 接口变化后怎样检查客户端？

将 OpenAPI 版本和样本来源记在 `Docs/API/`。使用生成客户端时，生成文件放在对应模块的 `api/generated/`，由接口函数包装。手写客户端也要让 Zod Schema 对照同一批响应样本。用 MSW 模拟状态、正文和响应头，再通过真实的浏览器请求核对代理是否保留了版本条件。缓存键、表单草稿和展示文案留在生成代码之外。

### 10. 页面要覆盖哪些状态？

页面通过 Hook 读取状态，组件根据参数渲染。事件处理器触发提交或跳转。渲染函数保持纯粹，订阅外部事件时同时定义清理操作。

| 数据状态 | 首次加载或切换条件 | 已经有可展示的数据 |
| --- | --- | --- |
| 加载中 | 显示骨架屏或进度 | 保留相同条件下的旧内容，标注刷新中 |
| 成功但为空 | 区分尚无数据和筛选无结果 | 提供重置筛选或合适的新增入口 |
| 失败 | 给出重试或返回入口 | 表明刷新失败，避免把旧数据当作最新值 |
| 成功且有数据 | 展示内容和操作 | 依据稳定的资源 ID 更新对应行 |

用 Ant Design 的主题变量统一颜色与间距，Tailwind 使用相同的样式约定。列表用稳定 ID 作 `key`。长文本截断后要能通过键盘或触控查看全文。对话框打开时管理焦点，关闭后将焦点送回触发按钮。用长译文、窄窗口和键盘操作检查布局。

公共文案归 `services/i18n/`，业务文案放在所属模块的 `resources/locales/`。关键路由设置 ErrorBoundary，局部渲染异常时仍能返回其他页面。请求失败交给查询或表单状态处理。生产日志走统一 Logger，记录页面、版本、操作和可关联的请求标识，剔除输入内容和凭据。

#### 10.1 浏览器里的数据可以保留多久？

列出每项数据的归属、存储位置和清理时机。可分享的筛选条件放入 URL，凭据、个人资料和敏感草稿不能随链接、埋点或异常附件一起发出。外部文本默认按文本呈现，确需富文本时集中处理允许的内容类型。多标签页切换账号时，旧页面要停止私有查询并重新确认身份。

#### 10.2 首屏和长列表怎样验证性能？

在相同浏览器、网络条件和样本规模下记录入口资源体积、首次可操作时间、列表滚动和筛选响应。首屏加载过多时先按路由拆分，长列表先检查服务端分页、重复请求和单行渲染成本，再评估虚拟滚动。在 `Docs/Testing/` 保存基线、允许的变化范围和对照结果。

### 11. 新增一个功能模块的标准流程

已有模块只多一个入口时，优先增加页面。只有功能拥有独立操作、数据范围和对外接口时，才建立 `features/<feature>/`。从领取需求到发起评审，按以下顺序交付。

1. **确定入口。** 写清访问路径、权限、退出行为与验收条件，通过 `index.ts` 公开可访问页面。
2. **对齐契约。** 固定 OpenAPI 版本，准备成功、空结果和错误样本，先实现 Schema 与接口函数。
3. **划分状态。** 标明 URL、表单、Query 与 Store 各自拥有的值，再实现查询、提交、取消和失效策略。
4. **接入界面。** 组合通用组件和模块内表单，补齐四态、键盘操作及多语言资源。
5. **注册路由。** 在 `app/routing/` 注册页面，验证直接打开、刷新和后退，确认无权限时不会发起受保护查询。
6. **交付证据。** 执行 `pnpm verify`，附关键状态截图、端到端测试结果与关联接口版本。

## 第五部分 代码质量与自动化测试

### 12. 本地自动修正，CI 独立检查

保存时由 Prettier 统一格式，ESLint 检查 Hooks、未使用变量和导入边界。在 `eslint.config.js` 中限制绕过 `index.ts` 的跨模块导入，并禁止共享能力层引用业务代码、基础设施层引用上层代码。可自动修复的内容在本地修改，合并检查只报告差异。

以下命令假设 `lint`、`typecheck`、`build` 分别检查源码、检查全部 TypeScript 项目和构建生产包。对单一 TypeScript 项目，`typecheck` 可以执行 `tsc --noEmit`。

```bash
pnpm install --frozen-lockfile
pnpm exec prettier --check .
pnpm lint
pnpm typecheck
pnpm exec vitest run
pnpm build
```

将安装依赖之后的检查封装为 `package.json` 中的 `verify` 脚本。下面是可合入 `scripts` 的示例，`check:generated` 由项目实现，用临时目录重新生成契约类型并比较差异。没有生成文件的项目可以省略这一项。

```json
{
  "scripts": {
    "verify": "prettier --check . && pnpm lint && pnpm typecheck && pnpm check:generated && vitest run && pnpm build"
  }
}
```

开发者、CI 和 AI 统一调用 `pnpm verify`。在具备浏览器、测试账号、受控服务和测试地址的环境再执行 `pnpm exec playwright test`。CI 保存失败截图和必要日志。用一对测试验证导入规则。应用路由可以通过 `features/<feature>/index.ts` 加载公开页面，设计系统组件导入同一页面时，检查必须失败。

### 13. 怎样证明改动没有破坏旧行为？

| 层次 | 工具与位置 | 关键断言 |
| --- | --- | --- |
| 数据契约 | Vitest，Schema 旁 | 拒绝错误类型、必填字段缺失和非法参数 |
| 查询与提交 | `renderHook`、独立 QueryClient、MSW | 正确生成键、传递取消信号、刷新受影响的列表 |
| 页面交互 | React Testing Library | 从按钮、输入框和提示判断四态、焦点与防重复提交 |
| 跨页面流程 | Playwright，`e2e/` | 深链接刷新、后退、切换账号与真实接口联调 |

测试按行为命名。MSW 在请求边界模拟 HTTP，保留实际的查询、解析和渲染代码。为每个用例重置请求处理器、缓存和计时器。模拟接口能验证页面的处理方式，发布前仍要用真实服务核对响应头和冲突处理。

## 第六部分 项目文档与团队协作

### 14. 新成员从哪个文件开始？

根目录 `README.md` 写清支持的运行时和包管理器、安装命令、本机配置、演示账号申请方式、首屏地址、检查命令与故障入口。让另一位开发者只按 README 启动一次，再把缺失的步骤补齐。

```text
Docs/
├── README.md                  文档索引
├── Architecture/Modules.md    模块、公开入口与依赖方向
├── Decisions/                 方案取舍和替代关系
├── Features/                  页面流程、权限与验收条件
├── Development/Setup.md       环境、代理与调试
├── Standards/Frontend.md      命名、状态与代码检查
├── DesignSystem/              主题、组件与无障碍要求
├── API/                       OpenAPI 入口、联调与错误映射
├── Security/                  会话、数据范围与敏感字段
├── Testing/                   样本、浏览器矩阵和回归清单
├── Release/                   构建、发布和回退
├── Operations/                监控、告警与值班入口
├── Troubleshooting/           常见问题与排查路径
└── AI/
    ├── README.md               按任务索引文档
    ├── Workflow.md             实施与验证步骤
    ├── Permissions.md          操作范围和环境授权
    ├── Review.md               评审要求与证据
    └── Templates/              新功能、修复和评审模板
```

`CONTRIBUTING.md` 约定从 Issue 到合并请求的流程。改动说明写明受影响的页面、状态归属、接口变化、验证结果和回退方式。界面改动附关键状态截图，接口变更指向同一版契约，用户能感知的变化进入 `CHANGELOG.md`。

## 第七部分 AI 协作规范

### 15. 怎样让不同工具遵守同一套规则？

根目录 `AGENTS.md` 为 Codex 等工具提供最短可执行指令，列出允许修改的范围、依赖方向、验证命令和文档索引。Claude Code 与 Gemini CLI 分别通过 `CLAUDE.md`、`GEMINI.md` 引用统一入口。Cursor 和 Copilot 按需在 `.cursor/rules/`、`.github/copilot-instructions.md` 补充工具差异。

已有仓库若使用 `AI_RULES/RULES.md`，让统一入口指向该索引，按任务读取工作流程、开发约束和项目背景。一条规则只维护一处，新项目可以直接链接 `Docs/` 中对应的规范。

| 工作阶段 | AI 需要提供的结果 | 人工评审重点 |
| --- | --- | --- |
| 阅读需求 | 相关模块、公开入口与现有测试 | 是否遗漏权限或已有组件 |
| 确认方案 | 改动文件、状态归属与接口假设 | 是否引入重复缓存或新依赖 |
| 实现 | 依次修改 Schema、API、Hook 和界面 | 有无绕过类型检查、路由守卫或错误状态 |
| 验证与交接 | 实际执行的命令、结果和未覆盖场景 | 失败证据、截图与回退方式是否齐全 |

把可读路径和写权限分开记录在 `Docs/AI/Permissions.md`。只提供脱敏样本，依赖引入、发布和生产操作按团队权限流程执行。用新会话复述目标模块和验证命令，可以检查工具是否找到了正确入口。

## 第八部分 构建、发布与运行维护

### 16. 怎样保证上线后仍能打开每一个页面？

把提交号、锁文件、公开配置与构建产物关联。采用构建时环境变量时，各环境分别生成并验收对应产物。要把同一份产物从测试环境发布到生产环境，需把随环境变化的配置改为启动时加载并校验。

| 部署对象 | 约定 | 上线后验证 |
| --- | --- | --- |
| HTML 入口与运行时配置 | 及时重新验证版本 | 新会话能加载新版本 |
| 带内容指纹的静态资源 | 长期缓存，保留上一版仍引用的文件 | 旧标签页能继续打开懒加载页面 |
| 前端路由 | 仅页面导航回退到 `index.html` | 直接刷新深层页面仍能进入 |
| API 与静态文件 | 单独匹配并保留真实错误 | 不存在的接口和脚本不会收到首页 HTML |

发布前保留上一版产物和对应配置。先给部分流量使用新版本，按版本查看白屏、脚本加载失败、接口错误和关键操作成功率。超过发布计划约定的阈值时停止扩大流量，恢复旧入口和配置，重新验证深链接及一次真实操作。

## 第九部分 React 管理后台实践

### 17. 技术选型与设备模块目录

示例面向运营人员使用的设备管理后台。具体小版本随项目锁文件固定，下面列出各项技术负责的工作。

| 范围 | 项目选型 |
| --- | --- |
| 运行与构建 | React 18 或 19、TypeScript 5.x、Vite、pnpm |
| 路由与布局 | React Router 6 及以上、Ant Design 5.x、Tailwind CSS |
| 数据与状态 | Axios、Zod、TanStack Query v5、Zustand |
| 多语言与检查 | react-i18next、ESLint 9 及以上、Prettier |
| 测试与部署 | Vitest、React Testing Library、MSW、Playwright、Nginx |

```text
src/
├── app/routing/
│   ├── index.tsx
│   ├── paths.ts
│   └── guards.tsx
├── infrastructure/http/
│   ├── client.ts
│   ├── interceptors.ts
│   └── errors.ts
├── design-system/components/
│   ├── Table/
│   └── Dialog/
├── features/devices/
│   ├── index.ts
│   ├── api/devices.api.ts
│   ├── schemas/device.schema.ts
│   ├── hooks/
│   │   ├── deviceKeys.ts
│   │   ├── useDevicesQuery.ts
│   │   ├── useDeviceQuery.ts
│   │   └── useRenameDevice.ts
│   ├── components/
│   │   ├── DeviceTable.tsx
│   │   ├── RenameDeviceDialog.tsx
│   │   └── RenameDeviceDialog.test.tsx
│   ├── pages/DeviceListPage.tsx
│   └── resources/locales/zh-CN.json
└── tests/
    ├── setup.ts
    ├── mocks/devices.ts
    └── fixtures/devices.ts
e2e/
└── rename-device.spec.ts
```

`features/devices/index.ts` 只向路由表公开列表页。改名对话框在模块内组合通用 Dialog 和业务表单，保存操作留在 `useRenameDevice.ts`。筛选条件在 URL，列表和详情在 Query，草稿在表单。这个功能没有需要跨页面共享的客户端状态，因此没有建立 `features/devices/stores/`。

### 18. 两个人同时改名，页面应该保留哪一份值？

可以先[打开双端改名演示](/demos/device-rename/index.html)，再对照[设备读写 OpenAPI 示例](/demos/device-rename/openapi.json)核对请求头、响应和错误码。 联合验收时让 Web 充当 A、App 充当 B。单独验证浏览器行为时，用第二个浏览器会话代替 B。

#### 18.1 从打开对话框到保存成功

准备一条测试设备 `device-001`，初始名称为「客厅灯」。用两个有编辑权限的会话 A、B 打开同一条记录。列表页只用来定位设备，打开编辑器后分别请求单条详情。

```text
GET /api/v1/devices/device-001
响应 200
ETag: "device-001-v7"

{"id":"device-001","deviceName":"客厅灯"}
```

这里和下文只列出联调需要观察的业务字段与版本头，公共请求头由网络层补齐。详情接口同时返回资源与版本，应用原样保存包含引号的强 `ETag`。集合的版本不能代替单条记录的版本。

A 把名字改为「书房灯」。接口函数把打开时保存的版本放入 [If-Match](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-Match)。

```text
PATCH /api/v1/devices/device-001
If-Match: "device-001-v7"

{"deviceName":"书房灯"}
```

成功时服务端返回 `200`、更新后的资源和 `ETag: "device-001-v8"`。更新当前会话的详情缓存，关闭弹窗并重新查询相关列表。如果原筛选条件是「客厅」，改名后这一行应该从结果中消失。

#### 18.2 保留草稿，处理版本冲突

B 已输入「卧室灯」。即使 B 的详情缓存因窗口重新获得焦点而更新，它的编辑草稿仍基于 `v7`。下面的伪代码把草稿版本和最新详情分开。

```text
打开编辑器(详情)
    草稿 = { id: 详情.id, 名称: 详情.deviceName, 基准版本: 详情.etag }

保存(草稿)
    如果已有提交在进行，结束本次操作
    发送 PATCH，If-Match 使用草稿.基准版本
    成功时，用响应更新详情，刷新相关列表，关闭编辑器
    收到 412 时，重新读取详情，保留草稿并显示双方的值
    收到 428 时，提示缺少版本信息，重新获取详情后请用户确认
    结束时，解除提交锁
```

冲突界面同时显示「服务器当前名称：书房灯」和「你的输入：卧室灯」。B 可以放弃编辑，也可以在明确确认后，以刚看到的 `v8` 为新基准再次保存。若服务端又有更新，仍需重新确认。

#### 18.3 哪些结果证明联调完成？

| 操作 | 可观察的结果 |
| --- | --- |
| A 连续点击两次保存 | 请求记录只有一次有效提交，成功后列表与详情一致 |
| B 仍以 `v7` 提交 | 收到 `412` 和 `DEVICE_VERSION_CONFLICT`，输入未丢失，没有自动覆盖 |
| B 放弃编辑 | 再次打开显示「书房灯」，服务端仍为 `v8` |
| 重新制造冲突，B 确认使用自己的输入 | 以最新确认的版本提交，成功后两端重读结果一致 |
| 模拟未携带 `If-Match` | 收到 `428` 和 `PRECONDITION_REQUIRED`，页面保留输入并提示恢复操作 |
| 返回列表并刷新 | 页码与筛选条件可恢复，旧查询不会覆盖当前结果 |

## 第十部分 总结与延伸阅读

### 19. 怎样验收第一个可交付版本？

- [ ] 从干净的代码副本启动工程，能确认环境、访问首屏并直接刷新子路由。
- [ ] 新模块从公开入口接入，页面、草稿、URL 和服务端数据各有明确归属。
- [ ] 加载、空态、失败、成功和并发冲突都有可操作的恢复路径。
- [ ] 契约检查、静态检查、组件测试、生产构建和关键浏览器流程均有记录。
- [ ] 从构建版本能查到提交、配置、监控入口和可回退的产物。

第一个页面就要把数据的来源和生命周期讲清楚。后续新增页面时，沿用模块入口、查询键和提交规则，团队就能独立修改页面，并用同一套验收条件发现跨页面问题。

要了解服务端怎样保证两次并发更新只有一次生效，可以对照[《后端项目规范》](/posts/architecture/backend-project-guidelines/)中的设备改名实践。

### 20. 引用资源

- [通用项目规范](/posts/architecture/project-guidelines/)
- [App 项目规范](/posts/architecture/app-project-guidelines/)
- 《React 项目规范》及配套前端 AI 协作资料（项目内部资料，`4. FrontEnd/`）
- [Vite · 环境变量与模式](https://vite.dev/guide/env-and-mode)
- [TanStack Query · 查询键](https://tanstack.com/query/v5/docs/framework/react/guides/query-keys)
- [TanStack Query · 查询取消](https://tanstack.com/query/v5/docs/framework/react/guides/query-cancellation)
- [OWASP · 授权检查](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [RESTful API 规范](/posts/protocol/restful-api-guidelines/)
- [双端改名交互演示](/demos/device-rename/index.html)
- [设备读写 OpenAPI 示例](/demos/device-rename/openapi.json)
- [MDN · If-Match](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-Match)
- [后端项目规范](/posts/architecture/backend-project-guidelines/)
