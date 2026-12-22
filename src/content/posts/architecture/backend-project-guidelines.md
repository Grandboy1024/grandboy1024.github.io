---
title: "后端项目规范：从零搭建 FastAPI 服务"
pubDatetime: 2026-12-21T19:00:39+08:00
description: "从空工程搭建按业务领域划分的 FastAPI 服务，明确接口契约、依赖注入、异步会话和事务边界。通过一次设备改名，验证并发更新、数据库迁移、自动化测试与上线回退。"
tags:
  - architecture
  - backend
  - python
  - fastapi
  - postgresql
---

**从零搭建一个 FastAPI 服务，怎样确认一次返回成功的请求，真的完成了用户想做的事？**

写第一个接口时，收到请求、修改一行数据、返回 JSON，看起来只需要一个函数。等第二个接口也要执行相同的业务规则，或者两个请求同时修改同一行数据，团队就需要明确谁来检查权限、谁决定能否修改、谁保证数据已经提交。

[《通用项目规范》](/posts/architecture/project-guidelines/)约定跨端依赖、契约维护与联合发布流程。本文沿用[《App 项目规范》](/posts/architecture/app-project-guidelines/)的阅读顺序，面向负责接口、数据库和服务交付的开发者。先搭建一个按领域组织的服务，最后用两个并发请求验证分层是否有效。

## 第一部分 项目整体结构

从左到右看，一个服务从建立仓库到完成第一次交付，需要处理以下工作。阅读时可以先找到当前要修改的目录，再查对应的规范。

```mermaid
flowchart LR
    A["项目全貌"] --> B["源码架构"] --> C["工程基建"]
    C --> D["开发规范"] --> E["质量保障"] --> F["团队协作"]
    F --> G["AI 协作"] --> H["构建发布"] --> I["联调实践"]
```

### 1. 项目完整目录结构

应用代码放在 `app/`，数据库的结构变化记录在 `alembic/`，验证行为的测试放在 `tests/`。三者一起提交，评审时就能看清一次业务变更影响了哪些数据和接口。带删除线的内容按需配置。

<pre class="astro-code" data-language="text" style="color:var(--foreground);background:var(--background);overflow-x:auto"><code>api-service/
├── app/
│   ├── __init__.py
│   ├── main.py                  暴露 ASGI 应用实例
│   ├── bootstrap/               应用层
│   │   ├── application.py       创建 FastAPI 应用
│   │   ├── lifespan.py          初始化和释放进程资源
│   │   ├── dependencies.py      绑定具体实现与依赖提供器
│   │   ├── middleware.py        注册中间件和异常处理器
│   │   └── routing.py           汇总领域路由与版本前缀
│   ├── domains/                 业务层，按领域组织接口、规则与数据
│   │   ├── auth/                认证与授权
│   │   ├── users/               用户资料
│   │   ├── products/            产品与型号
│   │   ├── orders/              订单与交易
│   │   ├── devices/             设备与绑定关系
│   │   └── ota/                 固件升级
│   ├── api/                     跨领域的 HTTP 接口约定
│   │   ├── schemas.py           字段别名和通用数据契约
│   │   ├── pagination.py        分页参数与结果模型
│   │   ├── responses.py         通用响应头与响应构造
│   │   ├── exceptions.py        通用异常到 HTTP 响应的映射
│   │   ├── dependencies.py      请求范围内的技术依赖
│   │   └── middleware/          请求标识等通用中间件
│   ├── <s>integrations/</s>            外部服务适配
│   │   ├── <s>payment/</s>             支付渠道
│   │   ├── <s>sms/</s>                 短信
│   │   ├── <s>email/</s>               邮件
│   │   ├── <s>push/</s>                消息推送
│   │   └── <s>object_storage/</s>      对象存储
│   ├── <s>tasks/</s>                   通用任务能力
│   │   ├── <s>scheduler.py</s>         调度
│   │   ├── <s>dispatcher.py</s>        分发
│   │   └── <s>retry.py</s>             重试机制
│   └── infrastructure/          基础设施层
│       ├── config/              配置读取与校验
│       ├── database/            ORM 基类、引擎与会话工厂
│       ├── cache/               Redis 连接与缓存操作
│       ├── http/                出站 HTTP 客户端
│       ├── <s>messaging/</s>           消息队列连接与收发
│       ├── security/            凭据与签名处理
│       ├── logging/             结构化日志
│       ├── tracing/             链路上下文
│       └── monitoring/          指标采集与上报
├── alembic/
│   ├── versions/                版本化迁移脚本
│   ├── env.py                   注册模型元数据与迁移环境
│   └── script.py.mako           迁移模板
├── alembic.ini                  迁移工具入口
├── tests/
│   ├── conftest.py              应用、数据库与客户端测试依赖
│   ├── bootstrap/               应用组装与启动测试
│   ├── domains/                 按业务领域对应源码
│   ├── api/                     通用接口契约与异常映射
│   ├── <s>integrations/</s>            第三方服务适配测试
│   ├── <s>tasks/</s>                   调度、分发与重试测试
│   ├── infrastructure/          数据库、缓存与客户端测试
│   └── e2e/                     跨领域与真实服务联调
├── Docs/                        架构、契约、迁移与运行手册
├── <s>.github/</s>                     工作流、评审模板与 Copilot 指令
├── AGENTS.md                    项目约束与验证命令
├── <s>CLAUDE.md</s>                    Claude Code 入口
├── <s>GEMINI.md</s>                    Gemini CLI 入口
├── <s>.cursor/rules/</s>               按目录生效的 Cursor 规则
├── .python-version              Python 版本
├── pyproject.toml               依赖、Ruff、mypy 与 pytest 配置
├── uv.lock                      依赖锁文件
├── .env.example                 配置项和示例占位值
├── .gitignore                   排除凭据、虚拟环境和运行产物
├── .editorconfig                编辑器基础约定
├── Dockerfile                   服务镜像
├── docker-compose.yml           本地数据库、缓存及联调依赖
├── Makefile                     封装常用开发任务
├── README.md                    环境准备、启动和自检
├── CONTRIBUTING.md              贡献与评审流程
└── CHANGELOG.md                 接口与版本变化</code></pre>

一份需求能否独立交付，取决于这几个位置之间的关系。先找到负责业务的领域，才能判断是否需要修改共享代码、数据库和部署配置。

## 第二部分 源码架构与模块设计

### 2. 四个逻辑层怎样对应源码目录？

本项目采用**模块化单体**。多个业务领域随同一个应用构建和部署，各自维护业务规则、公开操作和数据访问实现。`app/` 是整个服务的源码根目录，应用的组装工作放在它下面的 `bootstrap/`。

![后端应用层 bootstrap，业务层 domains，共享能力层 api、integrations 和 tasks，基础设施层 infrastructure](../../../assets/images/backend-project-layers.svg)

| 逻辑层 | 对应目录或文件 | 负责什么 |
| --- | --- | --- |
| 应用层<br>Application Layer | `main.py`、`bootstrap/` | 创建应用，注册路由、中间件和任务，绑定依赖与生命周期 |
| 业务层<br>Business Layer | `domains/` | 定义各领域的操作、权限、业务规则和事务边界 |
| 共享能力层<br>Shared Capabilities Layer | `api/`、`integrations/`、`tasks/` | 统一 HTTP 协议处理、第三方服务接入和任务调度 |
| 基础设施层<br>Infrastructure Layer | `infrastructure/` | 提供配置、数据库、缓存、网络、消息传输和运行监控 |

#### 2.1 依赖可以跨过哪些层？

**上层可以按需依赖下层，下层不能反向依赖上层。** `bootstrap/` 负责把各层组装起来。领域路由可以引用 `api/` 的分页契约，领域仓储可以直接使用 `infrastructure/database/` 的会话。共享能力层可以使用基础设施，基础设施不导入领域代码或应用入口。

同一个动作往往涉及几个目录。以定时任务为例，`bootstrap/` 注册任务入口，`domains/<domain>/tasks.py` 调用所属领域的业务用例，`tasks/` 负责调度与分发，`infrastructure/messaging/` 负责传输消息。调度器接收注册进来的处理函数，无需知道哪些业务状态允许重试。

#### 2.2 名称相近的文件怎样区分？

下面的路径都相对于 `app/`。判断文件归属时，可以看改动影响的是单个领域、所有接口，还是整个应用的组装方式。

| 需要修改的内容 | 负责的位置 |
| --- | --- |
| 登记某个领域的路由及版本前缀 | `bootstrap/routing.py` |
| 定义特定资源的路径、参数和响应字段 | `domains/<domain>/router.py` 与 `schemas.py` |
| 定义所有领域遵守的分页约定 | `api/pagination.py` |
| 创建数据库引擎和会话工厂 | `infrastructure/database/session.py` |
| 为一次 HTTP 请求提供会话并负责释放 | `api/dependencies.py` |
| 根据当前身份和会话构造领域服务 | `domains/<domain>/dependencies.py` |
| 决定当前环境使用哪个实现 | `bootstrap/dependencies.py` |

`integrations/` 负责把外部渠道的调用和返回值转换为稳定的接口。是否允许调用、调用成功意味着哪项业务完成，仍由 `domains/` 判断。外部服务适配器通过 `infrastructure/http/` 访问网络。

### 3. 领域内部的四个角色怎样分工？

项目的四个逻辑层决定代码放在哪里。进入 `domains/<domain>/` 后，Router、Service、Repository 和 Model 分别负责一次请求的接入、业务判断、数据访问和持久化映射。这四个角色都属于项目的业务层。

#### 3.1 标准领域怎样处理一次请求？

下图实线表示请求从接入到持久化的调用方向，虚线表示路由使用的契约和依赖。

```mermaid
flowchart LR
    R["Router 接入"] --> S["Service 业务"] --> Q["Repository 仓储"] --> M["Model 数据映射"]
    R -.-> V["Schemas 输入输出"]
    R -.-> D["Depends 依赖注入"]
```

| 文件 | 负责什么 | 评审时看什么 |
| --- | --- | --- |
| `router.py` | 声明路径、方法、请求头和响应类型，调用 Service | 没有 SQL 或直接提交事务的代码 |
| `schemas.py` | 校验请求、序列化响应，明确哪些字段对外可见 | 外部字段与数据库列能分别演进 |
| `dependencies.py` | 组装当前身份、权限上下文和业务服务 | 通用技术依赖与领域准入条件分开 |
| `service.py` | 执行用例、校验规则、协调仓储和事务 | 不需要构造 FastAPI Request 就能测试业务 |
| `repository.py` | 按范围查询、更新、预加载和加锁 | 参数绑定，返回清晰的结果或可识别的错误 |
| `models.py` | ORM 字段、索引、外键与约束 | 存储规则由模型和迁移共同表达 |
| `exceptions.py` | 定义本领域可识别的失败原因 | 调用方不需要解析数据库错误文本 |
| `tasks.py`（按需） | 把任务参数交给领域用例处理 | 复用 Service 中的规则，不重复实现 HTTP 路由逻辑 |

新增只读接口时可以复用已有 Service 和查询。一个用例需要多个仓储时，由 Service 决定执行顺序和原子性，Router 只接收一次明确的操作结果。

#### 3.2 复杂领域何时需要进一步拆分？

简单的查询或写入沿用上面的文件结构。若同一套规则要同时服务于 HTTP、定时任务和消息消费，先让多个入口调用同一个 Service。只有当状态流转、外部协作和存储方案都需要独立演进时，再在这个领域内部拆出用例、规则和适配器。

```text
app/domains/<domain>/
├── router.py          HTTP 入口
├── schemas.py         领域的请求和响应模型
├── dependencies.py    领域服务的依赖提供器
├── tasks.py           后台任务入口
├── use_cases/         编排业务操作和事务
├── rules/             独立于框架的判断与状态转换
├── ports/             用例要求的仓储或外部操作接口
└── adapters/          持久化模型、仓储实现和外部结果转换
```

用例依赖本领域定义的操作接口。领域适配器实现接口，按需调用通用服务和基础设施。应用层负责选定实现。这样替换外部渠道时，可以用相同的输入和断言测试业务规则，其他领域也无需跟着改变目录。

### 4. 两个领域如何共同完成一项操作？

先确定业务规则与数据分别由谁维护。需要另一领域的数据时，调用对方公开的 Service 方法或通过其 `dependencies.py` 使用有明确含义的依赖。调用方接收标识、值对象或结果模型，不穿透到对方的私有仓储和 ORM 类型。

同一数据库中的多项变更必须同时生效时，指定最外层用例拥有事务。被调用的领域提供可参与该事务的操作，不自行提交。若形成双向依赖，把协作顺序交给上层用例，保持双方仍能独立测试。

跨进程通知无法跟随数据库事务一起回滚。对必须送达的通知，可以在同一事务写入待发送记录，提交后由独立任务投递，消费端按事件标识去重。只有业务确实要求可靠投递时才引入这套机制。

先用领域目录和公开操作隔离实现，再用导入检查阻止绕过边界。只有确实需要独立构建、发布或跨项目复用时，才把稳定的模块提取为包。独立部署还需核对跨域事务、故障处理和数据归属。

## 第三部分 工程基建

### 5. 怎样从空工程启动第一个服务？

`uv`、锁文件和脚本让本地与持续集成（CI）使用一致的环境。数据库连接池、Redis 客户端和日志则在服务运行期间工作。先初始化项目并声明依赖，再接入这些运行时资源。

```bash
uv init --python 3.12 api-service
cd api-service
uv add fastapi uvicorn "pydantic>=2,<3" pydantic-settings
uv add "sqlalchemy[asyncio]>=2.0,<2.1" asyncpg alembic redis structlog
uv add --dev ruff mypy pytest pytest-asyncio httpx
uv run alembic init -t async alembic
```

以上命令只用于首次建仓。把模板的入口整理到 `app/main.py`，配置迁移环境和会话工厂后，按下面的顺序检查各项准备工作。

| 步骤 | 要做的事 | 完成标志 |
| --- | --- | --- |
| 确定工具链 | 在 `.python-version` 和 `pyproject.toml` 声明 Python 版本与依赖，提交 `uv.lock` | 新机器可以按锁文件安装 |
| 建立入口 | 在 `app/bootstrap/application.py` 创建应用并注册健康检查和异常处理器，由 `app/main.py` 暴露 `app` | 进程可启动，状态可观察 |
| 配置环境 | `app/infrastructure/config/` 通过 pydantic-settings 读取环境变量 | 缺少必要配置时指出变量名，不打印变量值 |
| 准备数据源 | 本地编排独立的 PostgreSQL、Redis 和测试数据 | 数据库升级到目标版本，测试环境可重建 |
| 接入首个领域 | 注册路由、依赖与测试 | 请求能经过真实校验和持久化，失败能回滚 |

在已经完成初始化的仓库中，先按 README 配置本地环境。下面假设 Compose 的服务名是 `postgres`、`redis`，项目已声明 Uvicorn，迁移目标已确认是本地开发库。

```bash
uv sync --locked
docker compose up -d --wait postgres redis
uv run alembic upgrade head
uv run uvicorn app.main:app --reload
```

第一次启动先检查服务就绪状态，再访问开发环境的 OpenAPI 文档，确认新路由、参数和返回值与约定一致。开发模式的自动重载只在本地使用。

### 6. 哪些资源跟随进程，哪些跟随请求？

在 `app/bootstrap/lifespan.py` 中创建可共享的客户端和工厂，请求到来时再创建带状态的会话。通过 FastAPI 的 [Lifespan](https://fastapi.tiangolo.com/advanced/lifespan/) 管理应用资源，通过 `Depends` 为当前请求组装依赖。

| 生命周期 | 对象 | 释放时机 |
| --- | --- | --- |
| 应用进程 | 配置、异步引擎、会话工厂、Redis 连接池、外部 HTTP 客户端 | 停止接收新请求，排空在途工作，关闭客户端与引擎 |
| 一次请求 | 请求标识、当前身份、业务 Service 与数据库会话 | 请求结束或异常退出时释放 |
| 一次业务操作 | 事务、行锁、待提交的改动 | 成功提交或失败回滚 |
| 独立后台任务 | 任务上下文和独立会话 | 任务结束后清理，不能继续使用请求会话 |

[SQLAlchemy 异步会话](https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html)携带可变的事务状态。多个并发任务各用独立的 AsyncSession。同一事务内的仓储调用顺序执行，共用当前会话。连接预算要把副本数、每个副本的进程数、连接池上限和后台任务一起计算。

数据库会话依赖负责创建、提供和关闭会话。**业务 Service 在返回成功结果前完成事务提交**。身份查询若已触发数据库事务，要么纳入同一事务边界，要么使用独立的读取会话，避免在活动事务中重复开始事务。

### 7. 环境隔离怎样验收？

`.env.example` 列出配置名、用途、格式和本地占位值。数据库连接、签名密钥与外部凭据由对应环境注入。测试库和 Redis 测试命名空间要能明确辨认，初始化及清理脚本在目标不明确时停止执行。

存活检查用于识别进程是否还能响应，就绪检查用于判断是否可以接收流量。让一项必需依赖暂时不可用，验证服务退出就绪状态，恢复后再接流量。对可选依赖单独约定降级行为，避免一个次要服务故障导致全部实例反复重启。

## 第四部分 接口与数据开发规范

### 8. 接口怎样定义输入、输出和错误？

#### 8.1 从资源和方法开始

对外遵循[《RESTful API 规范》](/posts/protocol/restful-api-guidelines/)。集合路径以 `/api/v1/` 开头，资源名用复数，多个单词用短横线连接。Python 内部采用 `snake_case`，对外查询参数和 JSON 字段采用 `camelCase`。

| 契约位置 | 工程约定 | 验证方式 |
| --- | --- | --- |
| 路径与查询 | 显式声明别名、必填性、范围和排序白名单 | 非法排序返回 `400`，不把客户端字段直接拼入 SQL |
| 请求体 | Pydantic v2 分别定义创建、局部更新模型 | 检查缺省、显式清空、空串和非法类型 |
| 响应体 | 单独定义公开 Schema，按别名序列化 | OpenAPI、实际 JSON 与前端样本使用相同字段 |
| ID、金额 | 对外用字符串，金额表示最小货币单位 | 内部使用整数或 Decimal，禁止浮点金额 |
| 时间 | 具体时刻使用 UTC，RFC 3339 固定毫秒，纯日期单独表示 | 服务端生成创建和更新时间，忽略客户端传入的服务端时间 |

`PATCH` 处理时只提取显式提交的字段。Pydantic 模型使用 `model_dump(exclude_unset=True)` 保留「省略」与「传入 `null`」的区别。只有契约允许清空的字段才接受 `null`。输出对无值的字段按响应约定给出空字符串、零或空数组，避免把字段缺失误当成部分更新。

偏移分页从 `page=1` 开始，`pageSize` 默认 20、最大 100。排序方向为 `asc` 或 `desc`，默认降序。追加唯一字段作为同值时的排序依据。响应为 `items`、`page`、`pageSize` 和 `total`。高频变化的大列表按契约改用 `cursor` 与 `limit`，不返回 `total`。

#### 8.2 HTTP 状态与响应正文怎样配合？

成功时直接返回资源或集合。错误时从 HTTP 状态判断类别，从 `code` 判断具体原因，`message` 用于展示，按需用 `details` 指明字段和原因。客户端无需通过成功包装字段再次判断请求是否成功。

| 处理结果 | 状态和响应 |
| --- | --- |
| 查询、修改成功 | `200`，返回约定的资源，GET 同时提供 `ETag` |
| 新建成功 | `201`，返回创建结果 |
| 异步受理 | `202`，给出任务标识或查询入口 |
| 完成且无结果、条件读取未变化 | 分别返回 `204`、`304`，均无正文 |
| 参数格式错误、内容语义校验失败 | 分别按契约返回 `400`、`422` |
| 身份无效、权限不足、资源不存在 | 分别返回 `401`、`403`、`404` |
| 业务状态冲突、版本不匹配、缺少前置条件 | 分别返回 `409`、`412`、`428` |
| 超出频率、内部错误、服务暂不可用 | 分别返回 `429`、`500`、`503` |

`app/api/exceptions.py` 统一处理框架 HTTP 异常、输入校验异常和未预期异常。领域声明业务错误，`app/bootstrap/middleware.py` 在注册处理器时把各领域的错误映射交给通用处理器，避免 `api/` 导入具体领域。把端点实际返回的错误模型和状态同步到 OpenAPI。响应模型校验失败属于服务端契约错误，不能让调用方修改输入来解决。

#### 8.3 身份验证和资源授权放在哪里？

签名接口通过 HTTPS 提供。按 REST 文档第 2.4.4 节的详细流程，检查时间戳，验证签名，原子登记随机值，再执行令牌和权限校验。有正文时校验 `Content-Digest` 与收到的原始字节，避免先重新序列化再比对。

公共验证由接入层统一执行。时间偏差限 ±300 秒，同一 `X-Key-Id` 下的 `X-Nonce` 在 600 秒内不可复用。登记结果不确定时停止处理，不能当作首次请求。签名失败返回约定的错误码与 `X-Request-Id`，日志和响应都不输出密钥或签名原文。

Web 管理后台通过受控的同源服务端代理发起签名请求。代理校验浏览器会话，按允许的目标和方法转发，保留资源条件与真实用户身份。后端按[资源授权原则](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)检查当前用户是否可以对这一条资源执行当前操作。仓储查询和条件更新都带上已授权的数据范围。

### 9. 怎样处理事务、重复请求与并发修改？

#### 9.1 事务由谁开启，失败时谁回滚？

一次业务操作可能改动多张表。先圈出必须一起成功或一起失败的写入，再由最外层 Service 统一控制事务。下面的伪代码省略框架语法，强调先后顺序。

```text
执行用例(操作人, 输入)
    开始事务
        读取当前权限范围内的数据
        检查业务条件
        通过仓储写入全部变更
        构造并校验返回结果
    正常退出时提交，任一步失败则回滚
    提交成功后返回结果
```

仓储需要数据库生成的标识时可以先 `flush`，最终提交仍归 Service。数据库约束失败时先让事务回滚，再把已知原因转换为领域错误。未知错误保留内部异常链，对外返回统一的服务端错误。

即使数据库已提交，响应仍可能因网络中断而丢失。事务保证同一批数据库改动的原子性，客户端再次发送请求时还需要业务层识别重复操作。

#### 9.2 创建重试与并发修改分别怎样处理？

| 问题 | 客户端提供 | 服务端保证 |
| --- | --- | --- |
| 同一次创建或支付因超时重发 | 同一 `Idempotency-Key` 和相同请求体 | 24 小时内识别同一次操作，完成后返回首次结果 |
| 同一幂等键用于另一份内容 | 相同键、不同正文 | `422`，不执行第二次写入 |
| 两个编辑者从同一版本出发 | GET 返回的强 `ETag`，更新时通过 `If-Match` 原样提交 | 只有版本匹配的写入可以生效 |
| 写请求漏带条件或条件已过期 | 缺失或旧的版本标识 | 分别返回 `428` 或 `412`，不能覆盖已有改动 |

创建类接口要按调用主体、操作和幂等键限定记录范围，用唯一约束或原子占位协调并发请求。相同请求已经在处理时，按接口约定等待或查询第一次操作的结果。关联本地业务写入与幂等结果，避免写入成功却没有留下可查询的记录。涉及外部支付时，还要用同一个业务流水号核对渠道结果。

更新类接口按 [If-Match 的强比较规则](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-Match)匹配版本。把资源标识、授权范围和预期版本放进同一次数据库更新条件，或在事务内加锁后重新判断。只在写入前查一次版本，两个请求仍有可能同时通过检查。

### 10. 仓储、查询与缓存怎样划分？

`models.py` 声明数据库类型、外键、唯一性和索引。`repository.py` 为具体用例选择查询列、稳定排序、分页与关联加载方式。查询使用 SQLAlchemy 表达式或绑定参数，允许排序的外部字段先映射到列对象。

| 现象 | 排查路径 | 完成标志 |
| --- | --- | --- |
| 每多一条结果就多查一次关联表 | 检查循环中的关联属性访问，按需使用 `selectinload` 或 `joinedload` | 增加样本后查询次数不再逐条增长 |
| 序列化时触发数据库访问 | 在会话有效时显式加载所需字段并组装结果 | 会话关闭后仍能序列化 |
| 多页出现重复记录 | 检查排序是否唯一、数据是否频繁变化 | 固定快照下分页完整，变化频繁时采用游标 |
| 更新后仍读到旧数据 | 检查缓存范围、失效时机及旧查询回填 | 提交后失效，旧版本不能覆盖更新的值 |

Redis 的使用场景分开设计。可重建的查询缓存失效时按容量限制回源。承担重放检测、身份撤销或其他准入判断的数据要定义明确的失败策略。缓存键应包含必要的租户和资源范围，并约定有效期、失效责任方与重建方式。

### 11. 数据库结构怎样随版本演进？

模型变化后，在开发库生成迁移候选文件，评审通过后提交到 `alembic/versions/`。由 `alembic/env.py` 加载各领域模型和 `app/infrastructure/database/base.py` 中的元数据，避免 ORM 基类反向导入业务表。确认目标库和模型清单后再生成脚本。

```bash
uv run alembic current
uv run alembic revision --autogenerate -m "add resource version"
```

[Alembic 的自动生成说明](https://alembic.sqlalchemy.org/en/latest/autogenerate.html)列出了需要人工判断的差异。逐项检查 `upgrade()`、`downgrade()`、数据回填、索引、锁表影响和重命名。对删除列再新增列的结果，先确认原数据是否要保留。

对已有数据采用分阶段发布。先增加新旧程序都能使用的结构，再部署能维护新字段的程序，分批回填并核对。等旧实例退出、回退窗口结束后，再收紧约束或移除旧字段。降级脚本无法恢复已丢失的数据，涉及数据损失的变更还要验证备份恢复或前向修复方案。

### 12. 异步任务和日志要留下哪些信息？

异步端点使用异步驱动和 HTTP 客户端，显式设置超时。阻塞式或耗时计算移到合适的执行环境。需要在服务重启后继续的任务要持久化进度，记录重试上限、失败原因和人工处理入口。

用 structlog 输出结构化日志。请求入口建立 `requestId` 与链路上下文，向下传递 `traceId`。将路由模板、状态码、处理耗时、发布版本和错误码关联起来。客户端通过 `X-Request-Id` 提供定位线索，服务端据此查找对应日志。生产环境不通过 `print` 输出原始请求、令牌、连接串或完整用户资料。

#### 12.1 外部服务超时后，任务能否重试？

`integrations/` 区分明确拒绝、临时不可用与结果未知。`tasks/` 提供延迟、次数上限和失败记录。业务 Service 判断这次操作能否重试，涉及外部写入时先用业务流水号核对结果。把运行记录中的任务 ID、请求标识和外部流水号关联起来，人工恢复时才有证据判断该继续还是停止。

验收时分别模拟调用超时、重复投递、进程在外部操作成功后退出。确认未产生第二次业务效果，超过重试上限后能找到失败任务及处理人。把队列等待时间和最老待处理任务的年龄纳入监控。

### 13. 新增一个业务领域的标准流程

如果只是为已有业务增加一种访问方式，优先复用已有 Service。独立的数据所有权、业务不变量和公开操作都已明确时，再创建 `app/domains/<domain>/`。

1. **划分边界。** 写清输入、准入条件、资源归属、事务范围和需要其他领域提供的公开操作。
2. **评审契约。** 提供 OpenAPI 草案与样本，明确状态码、并发条件、错误码及旧调用方的升级顺序。
3. **实现持久化。** 需要改表时提交模型、索引、迁移与恢复方案，验证仓储的查询范围和并发行为。
4. **实现用例。** 用 Service 编排授权、业务判断、事务及外部调用，在失败路径验证回滚或补偿。
5. **开放入口。** 用 `dependencies.py` 组装依赖，在 `bootstrap/routing.py` 注册路由，比较实际导出的 OpenAPI 和已评审版本。
6. **交付证据。** 在对应测试目录验证领域逻辑、真实数据库和接口行为。执行 `make verify`，记录镜像版本、关联客户端与尚需联调的场景。

## 第五部分 代码质量与自动化测试

### 14. 哪些检查应该自动执行？

本地保存时统一格式，提交前执行 Ruff 与 mypy。命名按 Python 约定，模块和函数用 `snake_case`，类型用 `PascalCase`，常量用大写下划线。公开操作声明参数与返回类型。通过导入检查或架构测试拦截 Router 直接使用数据库、Service 依赖 HTTP 对象和跨领域引用私有仓储。再用一对测试验证依赖方向。领域仓储可以引用 `infrastructure/database/` 的模型基类，基础设施反向导入领域模型时，检查必须失败。

本地可以运行 `uv run ruff check --fix .` 与 `uv run ruff format .`，再查看差异。CI 从锁文件恢复环境，只做检查，不自动修改待合并的提交。

```bash
uv sync --locked
uv run ruff check .
uv run ruff format --check .
uv run mypy .
uv run pytest -v
```

把安装后的检查收进 Makefile 的 `verify` 目标。下面假设工程已经提供 `check-contract`、`test-migrations` 和 `build`，分别在临时目录比较契约、在隔离库演练迁移和构建服务镜像。迁移测试与业务测试使用不同的数据库。

```makefile
.PHONY: verify
verify:
	uv run ruff check .
	uv run ruff format --check .
	uv run mypy .
	$(MAKE) check-contract
	$(MAKE) test-migrations
	uv run pytest -v
	$(MAKE) build
```

本地、CI 和 AI 统一执行 `make verify`。把经过评审的 OpenAPI 作为对照，流水线导出实际应用的契约并保留差异。删除字段、收紧必填条件和改变错误码都需要消费方确认。自动审查可以指出变化，业务语义和发布时序由评审人核对。

### 15. 每层测试分别证明什么？

`tests/domains/<domain>/` 对应 `app/domains/<domain>/`。在 `tests/conftest.py` 准备测试应用、依赖覆盖、数据库和异步客户端。每个用例结束后恢复依赖和数据。

| 测试文件 | 运行条件 | 需要证明的行为 |
| --- | --- | --- |
| `test_schemas.py` | 构造输入与输出样本 | 外部别名、时间精度、空值和缺省语义正确 |
| `test_service.py` | 可控制的仓储替身 | 非法状态停止执行，失败不会继续触发后续操作 |
| `test_repository.py` | 隔离 PostgreSQL | 唯一约束、查询范围、关联加载和条件写入正确 |
| `test_api.py` | pytest-asyncio、HTTPX AsyncClient 和测试应用 | 路由、状态码、错误正文和响应头符合契约 |
| `test_concurrency.py` | 独立连接、独立事务和同步起点 | 同一版本至多成功一次，失败方没有留下部分修改 |
| `tests/e2e/` | 启动真实应用和依赖服务 | 认证、签名、数据库和外部边界能协同工作 |

使用进程内客户端时，在测试夹具中显式启动和关闭应用生命周期。普通用例可以用可回滚的事务隔离数据。并发测试要先提交准备数据，让两个独立会话都能看见它，完成后再清理。共用一条测试连接会掩盖真实的竞争。

## 第六部分 项目文档与团队协作

### 16. 接口改动需要同步哪些文件？

`README.md` 提供最短启动路径，包含运行时版本、依赖安装、配置来源、启动顺序、迁移目标检查、健康检查地址、测试和停止方法。详细故障处理留给 `Docs/`，让首次接手项目的人能从症状找到对应操作。

```text
Docs/
├── README.md                   文档索引
├── Architecture/Modules.md     领域关系、事务边界和公开操作
├── Decisions/                  设计取舍及替代方案
├── Features/                   业务状态、准入条件与验收规则
├── Development/Setup.md        本地依赖、启动与调试
├── Standards/Backend.md        类型、分层与编码规范
├── API/                        OpenAPI、错误码与联调样本
├── Database/                   表关系、迁移、回填与恢复记录
├── Security/                   身份、授权、凭据与审计
├── Testing/                    测试数据、并发场景与隔离策略
├── Release/                    版本计划、上线顺序与回退条件
├── Operations/                 健康检查、监控与故障手册
├── Troubleshooting/            常见错误及定位步骤
└── AI/
    ├── README.md               按任务索引文档
    ├── Workflow.md             实施与验证步骤
    ├── Permissions.md          操作范围和环境授权
    ├── Review.md               评审要求与证据
    └── Templates/              新功能、修复和评审模板
```

用 OpenAPI 描述可生成的字段和状态，`Docs/API/` 补充业务约束、并发语义和调用顺序。`CONTRIBUTING.md` 约定 Issue、分支和评审流程。涉及结构变化的合并请求要附迁移差异、影响范围、执行时机和恢复证据。对外可见的变化写入 `CHANGELOG.md`，并标明相关客户端需要完成的工作。

## 第七部分 AI 协作规范

### 17. AI 修改接口之前要确认什么？

`AGENTS.md` 保存项目入口、分层约束、环境识别和必跑命令。Claude Code 与 Gemini CLI 通过 `CLAUDE.md`、`GEMINI.md` 引用统一入口。Cursor 和 Copilot 的专属约束分别放在 `.cursor/rules/` 和 `.github/copilot-instructions.md`。

已有 `AI_RULES/` 的工程可以从统一入口指向 `AI_RULES/RULES.md`，按任务读取工作流程、开发规范和项目背景。新项目使用 `Docs/AI/` 维护协作流程，架构和迁移规则直接链接团队文档，避免维护多份副本。

| 阶段 | 给 AI 的任务边界 | 评审人检查什么 |
| --- | --- | --- |
| 读取上下文 | 确认所属领域、公开操作、调用方和当前测试 | 是否误把某个调用方的需求推广到全局 |
| 对齐契约 | 列出输入、输出、状态码、权限和迁移差异 | 是否改变旧客户端仍在使用的行为 |
| 分层实现 | 先确定契约，再改模型、迁移、仓储、业务和路由 | 是否越过事务或授权边界 |
| 验证与交接 | 汇报实际执行的命令、失败原因与未测场景 | 是否有数据库、并发与升级验证证据 |

在 `Docs/AI/Permissions.md` 分开记录代码编辑、测试库执行、生产数据访问和发布权限。提供脱敏样本及隔离环境。生成迁移文件、在测试库演练和向生产执行迁移是三项不同的操作，执行前核对各自的目标和授权。

## 第八部分 构建、发布与运行维护

### 18. 代码和数据库怎样按顺序上线？

发布记录要关联提交、镜像标识、配置版本、目标迁移版本和 OpenAPI 差异。数据库变化先确认旧实例能继续运行，再允许新实例接入流量。

```mermaid
flowchart LR
    A["构建镜像"] --> B["隔离库演练"] --> C["执行兼容旧版的迁移"]
    C --> D["小范围发布"] --> E["核对指标"] --> F["扩大流量"]
```

| 阶段 | 放行依据 | 失败时怎么做 |
| --- | --- | --- |
| 发布前 | 空库和上一版本的数据副本均能升级，回填结果可验证 | 暂停发布，修正脚本和计划 |
| 数据库变更 | 指定一个迁移任务执行，确认版本和锁等待 | 阻止重复迁移，核对实际生效的操作 |
| 小范围发布 | 就绪正常，关键接口、错误率、延迟和连接池符合预期 | 暂停扩量，按版本和请求标识定位 |
| 应用回退 | 上一版仍能读取当前结构且不会破坏新增约束 | 先恢复可用服务，独立评估数据修复方案 |
| 清理旧结构 | 旧实例已退出，调用方均已切换，回退窗口结束 | 延后删除，保留可恢复的版本 |

不要让每个应用进程启动时都抢着执行迁移。应用版本回退也不应自动触发数据库降级。先核对线上数据和已执行的迁移，再由负责人决定保留结构、前向修复或按演练过的方案恢复。

### 19. 一次故障怎样从请求追到数据？

从受影响的操作、时间范围和 `X-Request-Id` 开始，关联服务版本、路由、调用方和下游耗时。先按版本区分发布问题与系统性问题，再看数据库连接等待、慢查询、缓存异常和任务积压。

业务冲突和系统故障分别统计。`412` 集中增加时，应检查客户端是否丢失了编辑版本或后台任务是否频繁修改资源。`5xx` 和延迟同时上升时，检查异常类型和依赖耗时。恢复后重放脱敏测试场景，把触发条件补进监控、自动化测试和操作手册。

## 第九部分 FastAPI 服务实践

### 20. 技术选型与设备模块目录

下面用设备管理服务演示如何把同一个契约落实到路由、事务与测试。项目在候选版本中确定实际运行版本，应用与 CI 按锁文件安装。

| 范围 | 项目选型 |
| --- | --- |
| 运行与接口 | Python 3.12 及以上、FastAPI、Uvicorn、Pydantic v2、pydantic-settings |
| 持久化 | PostgreSQL 17 或 18、SQLAlchemy 2.0 异步接口、asyncpg、Alembic |
| 缓存与观测 | Redis、`redis.asyncio`、structlog |
| 工具链 | uv、Ruff、mypy、Docker Compose |
| 测试 | pytest、pytest-asyncio、HTTPX、隔离 PostgreSQL 与 Redis |

```text
api-service/
├── app/
│   ├── main.py
│   ├── bootstrap/routing.py         挂载设备路由
│   ├── api/responses.py             写入资源版本头
│   ├── infrastructure/database/
│   │   ├── base.py                  模型基类与元数据
│   │   └── session.py               会话工厂
│   └── domains/
│       ├── auth/
│       │   └── dependencies.py      提供当前操作人和访问范围
│       └── devices/
│           ├── __init__.py
│           ├── router.py            GET、PATCH 与版本头
│           ├── schemas.py           DeviceResponse、RenameDeviceRequest
│           ├── dependencies.py      组装 DeviceService
│           ├── service.py           修改权限、业务条件与事务
│           ├── repository.py        授权范围内的条件更新
│           ├── models.py            Device 与版本字段
│           └── exceptions.py        设备不存在和版本冲突
├── alembic/versions/
│   └── 0042_add_device_version.py
└── tests/domains/devices/
    ├── test_schemas.py
    ├── test_service.py
    ├── test_repository.py
    ├── test_api.py
    └── test_concurrency.py
```

`bootstrap/routing.py` 负责注册设备路由。`domains/devices/router.py` 决定当前资源使用哪个版本，`api/responses.py` 负责将版本标签写入响应头。仓储使用 `infrastructure/database/` 提供的会话执行更新。改名不涉及外部渠道或后台任务，因此示例省略了 `integrations/` 和 `tasks/`。

假设已有设备表，迁移增加整数版本字段，为历史记录设置初始版本。所有能改变详情表示的写入路径都要维护版本。先验证旧数据能读取、所有写入端都已维护版本，再要求客户端提交编辑条件。

### 21. 两个请求同时改名，为什么只能成功一次？

可以先[打开双端改名演示](/demos/device-rename/index.html)，再对照[设备读写 OpenAPI 示例](/demos/device-rename/openapi.json)核对请求头、响应和错误码。 演示中 Web 为 A、App 为 B。下面使用真实数据库验证同样的条件更新规则。

#### 21.1 约定请求、响应和版本

准备设备 `device-001`，名称为「客厅灯」，测试版本为 7。A、B 两位操作人都有编辑权限。两人分别读取同一资源，得到相同的强版本标签。以下只列与本次验证直接相关的字段，签名和认证由测试客户端补齐。

```text
GET /api/v1/devices/device-001
响应 200
ETag: "device-001-v7"

{"id":"device-001","deviceName":"客厅灯"}
```

两个请求都携带 `If-Match: "device-001-v7"`，分别把名称改为「书房灯」和「卧室灯」。客户端原样传回标签，服务端检查标签是否属于当前资源并匹配当前版本。

```text
PATCH /api/v1/devices/device-001
If-Match: "device-001-v7"

{"deviceName":"书房灯"}
```

示例假设 A 先写入成功。响应为 `200`，正文为 `{"id":"device-001","deviceName":"书房灯"}`，版本头为 `ETag: "device-001-v8"`。B 随后使用旧标签，得到 `412` 和下面的正文。

```json
{
  "code": "DEVICE_VERSION_CONFLICT",
  "message": "设备信息已更新，请核对最新名称后再保存。",
  "details": [
    { "target": "If-Match", "reason": "VERSION_MISMATCH" }
  ]
}
```

`DEVICE_VERSION_CONFLICT` 与缺少条件时使用的 `PRECONDITION_REQUIRED` 是本例在接口文档中登记的错误码。客户端根据状态和错误码恢复编辑，提示文案可以随语言变化。

#### 21.2 把版本判断放进同一次更新

即使两名操作人都拿到了旧值，数据库也只能允许一条匹配当前版本的更新生效。下面是各层协作的伪代码，仓储把更新条件和版本递增放在同一条语句中。

```text
Router
    取得已认证的操作人和校验后的输入
    缺少 If-Match 时返回 428 PRECONDITION_REQUIRED
    校验资源标签，交给 Service 执行改名

Service
    开始事务
        检查操作人是否有编辑权限
        结果 = 仓储.按版本改名(授权范围, 设备ID, 预期版本, 新名称)
        如果没有匹配记录
            如果授权范围内查不到设备，报告资源不存在
            否则报告版本冲突
        从写入结果构造响应资源和新版本
    提交成功后，将结果交回 Router

Repository.按版本改名
    在同一次更新中
        条件 = 授权范围匹配 且 ID 匹配 且 version 等于预期版本
        写入 = device_name 设为新名称，version 增加 1
        返回 = 更新后的 ID、名称和版本
```

返回更新语句给出的版本，避免提交后重新读取时误把别人的下一次改动当作本次结果。第二个请求一旦无法匹配版本，就不能换成最新版本自动再次提交。是否接受覆盖由编辑者在看到新值后决定。

#### 21.3 怎样写一个不会依赖执行顺序的测试？

1. 在隔离库提交初始记录，确认两个独立会话都读到 `v7`。
2. 准备两个请求，分别使用各自的认证上下文和本次发送的随机值。两个请求使用同一个旧版本，名称不同。
3. 在两个请求都准备完成后同时放行。等待两个请求结束，再用第三个会话读取数据库。
4. 断言状态码排序后为 `[200, 412]`，最终版本恰好为 8，名称等于成功响应中的名称。不要固定断言 A 必须先成功。

再单独验证下面的失败分支，避免并发测试掩盖契约问题。

| 条件 | 预期结果 | 数据库检查 |
| --- | --- | --- |
| 缺少 `If-Match` | `428 PRECONDITION_REQUIRED` | 名称和版本不变 |
| 操作人没有编辑权限 | `403` | 未执行写入 |
| 有效范围内找不到记录 | `404` | 不创建新记录 |
| 在写入后、提交前模拟异常 | 返回统一服务端错误及请求标识 | 名称和版本一起回滚 |
| 冲突方重读 `v8` 并明确确认 | 携带新条件提交成功 | 版本推进到 9，只发生一次新写入 |

## 第十部分 总结与延伸阅读

### 22. 怎样验收第一个可交付版本？

- [ ] 新成员能从锁文件安装依赖，在独立环境建立数据库、运行迁移和启动服务。
- [ ] 每个领域都有明确的公开操作，路由、业务、持久化和模型职责可以分别验证。
- [ ] 请求和响应能与前端样本对照，权限不足、重复操作及版本冲突都有确定的行为。
- [ ] 自动检查覆盖类型、接口、真实数据库、回滚和独立会话并发测试。
- [ ] 每次部署都能查到镜像、迁移、监控和恢复记录，上一版本的可用性已经验证。

一次成功的写请求意味着操作经过授权、满足业务条件、数据已提交，并且返回了能让调用方继续工作的结果。把这些条件分别交给明确的代码和测试，才能从第一个接口扩展到多个协作领域。

要查看编辑者遇到 `412` 时怎样保留草稿、核对差异和再次提交，可以对照[《前端项目规范》](/posts/architecture/frontend-project-guidelines/)的同一组联调用例。

### 23. 引用资源

- [通用项目规范](/posts/architecture/project-guidelines/)
- [App 项目规范](/posts/architecture/app-project-guidelines/)
- 《FastAPI 项目规范》及配套后端 AI 协作资料（项目内部资料，`2. BackEnd/`）
- [FastAPI · Lifespan](https://fastapi.tiangolo.com/advanced/lifespan/)
- [SQLAlchemy · 异步 I/O 与会话](https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html)
- [RESTful API 规范](/posts/protocol/restful-api-guidelines/)
- [OWASP · 授权检查](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [MDN · If-Match](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-Match)
- [Alembic · 自动生成迁移](https://alembic.sqlalchemy.org/en/latest/autogenerate.html)
- [双端改名交互演示](/demos/device-rename/index.html)
- [设备读写 OpenAPI 示例](/demos/device-rename/openapi.json)
- [前端项目规范](/posts/architecture/frontend-project-guidelines/)
