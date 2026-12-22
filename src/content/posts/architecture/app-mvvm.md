---
title: "理解 App 中的 MVVM 架构"
pubDatetime: 2026-09-01T22:30:00+08:00
description: "用登录页讲清 App 中 MVVM 的职责划分、状态流转与测试方法，比较 MVC、MVP、MVVM 和 MVI，并讨论如何复用已有接口、组织数据模型和提取领域用例。"
tags:
  - architecture
  - mvvm
---

假设你正在开发一个 App 的登录页面。

需求很简单，页面上有两个输入框和一个登录按钮。用户输入账号和密码，点击登录按钮，App 向服务器发送登录请求。登录成功后进入首页，登录失败则显示错误提示。

对于这样一个简单的页面，我们很自然地会把这些逻辑写在一起。

用伪代码表示，大概是这样的。

```text
点击登录按钮时：
    获取账号和密码
    禁用登录按钮
    发送登录请求

    如果登录成功：
        跳转到首页

    如果登录失败：
        恢复登录按钮
        显示错误提示
```

代码很简单，功能也能正常运行。

过了几天，产品经理提出了一个新的需求。

> 用户输入完密码后，按下软键盘上的「完成」，也可以直接登录。

这个需求看起来很容易实现。我们只需要把登录请求抽成一个公共方法，让登录按钮和键盘都调用它。

```text
点击登录按钮时：
    禁用登录按钮
    执行登录()

按下键盘「完成」时：
    执行登录()

执行登录()：
    获取账号和密码
    发送登录请求

    如果登录成功：
        跳转到首页

    如果登录失败：
        恢复登录按钮
        显示错误提示
```

功能开发完了，测试时却发现了一个问题。

用户输入完密码，按下键盘上的「完成」，紧接着又点击了登录按钮。此时，服务器收到了两次登录请求。

**为什么两个入口已经共用了同一个登录方法，还会出现重复提交的问题？**

再看一眼上面的代码，就会发现，禁用登录按钮的逻辑写在了按钮的点击事件中。当用户通过键盘提交时，这段逻辑根本不会执行。

那我们在键盘的回调中也加上一行禁用按钮的代码，是不是就可以了？

```text
点击登录按钮时：
    禁用登录按钮
    执行登录()

按下键盘「完成」时：
    禁用登录按钮
    执行登录()
```

这样确实可以解决刚才的问题。

但如果用户连续按了两次键盘上的「完成」呢？

即使登录按钮已经被禁用，键盘仍然可能触发第二次登录。

仔细想想，我们真正想要实现的规则其实很简单。

**只要上一次登录请求还没有结束，就不允许再次发起登录请求，无论用户通过什么方式提交。**

既然如此，我们可以用一个状态来记录当前是否正在登录，并在执行登录之前统一进行判断。

```text
正在登录 = 否

点击登录按钮时：
    执行登录()

按下键盘「完成」时：
    执行登录()

执行登录()：
    如果正在登录：
        直接返回

    正在登录 = 是
    更新界面()
    发送登录请求

    如果登录成功：
        跳转到首页

    如果登录失败：
        正在登录 = 否
        更新界面()
        显示错误提示

更新界面()：
    如果正在登录：
        禁用登录按钮
        按钮显示「登录中…」

    否则：
        启用登录按钮
        按钮显示「登录」
```

现在，无论用户点击登录按钮，还是按下键盘上的「完成」，都会经过同一套判断逻辑。页面上的按钮也会根据当前的登录状态更新显示。

下面两张图展示了修改前后的区别。注意观察用户按下键盘右下角的「完成」后，上方登录按钮的变化。

<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:1rem">
  <figure style="margin:0 auto;max-width:360px">
    <img src="/images/posts/architecture/app-mvvm/keyboard-bypass.png" width="720" height="1200" alt="手指点按软键盘右下角的「完成」键，上方蓝色的「登录」按钮仍可点击" style="width:100%;height:auto;margin:0;border-radius:0.875rem" />
    <figcaption style="margin-top:0.5rem;text-align:center">修改前，登录请求已经发出，按钮仍然可以点击</figcaption>
  </figure>
  <figure style="margin:0 auto;max-width:360px">
    <img src="/images/posts/architecture/app-mvvm/shared-submit.png" width="720" height="1200" alt="手指点按软键盘右下角的「完成」键，上方按钮变灰并显示「登录中…」" style="width:100%;height:auto;margin:0;border-radius:0.875rem" />
    <figcaption style="margin-top:0.5rem;text-align:center">修改后，登录请求发出后，按钮被禁用并显示「登录中…」</figcaption>
  </figure>
</div>

到这里，重复提交的问题已经解决了。

在解决这个问题的过程中，我们也逐渐区分出了三件事情。

| 需要处理的事情 | 具体内容                           |
| :------------- | :--------------------------------- |
| 用户交互       | 点击登录按钮、按下键盘上的「完成」 |
| 状态管理       | 当前是否正在登录、是否允许再次提交 |
| 界面展示       | 按钮是否可用、是否显示「登录中…」  |

对于一个简单的登录页面，把这些代码写在一起似乎也没有什么问题。

但随着产品不断迭代，登录页面又陆续增加了许多需求。

- 账号或密码为空时，登录按钮不可用。
- 账号格式不正确时，在输入框下方显示提示。
- 登录过程中，显示加载动画。
- 密码错误时，提示剩余的尝试次数。
- 网络异常时，允许用户重新提交。
- 登录成功后，保存用户信息和登录凭证。
- 支持手机号验证码登录和第三方登录。

一个原本只有几十行代码的登录页面，开始承担越来越多的职责。

我们既要处理用户的点击和输入，又要管理页面的各种状态，还要调用网络接口、处理返回结果、保存用户数据，并在合适的时机更新界面。

**如果把这些逻辑全部写在同一个页面中，随着代码越来越多，修改一个功能时，就需要同时考虑它对其他功能的影响。**

这时候，我们就需要思考几个问题。

- **哪些代码应该负责界面的显示和用户交互？**
- **哪些代码应该负责管理页面状态和处理用户操作？**
- **哪些代码应该负责获取、处理和保存业务数据？**
- **如何让这些代码各自承担明确的职责，同时又能相互协作？**

这正是软件架构需要解决的问题之一。

## 1. MVVM 是什么？

MVVM 是 Model、View、ViewModel 的缩写。它是一种组织界面代码的架构模式，核心思路是把**界面如何呈现、页面当前处于什么状态、业务数据如何处理**这三件事分开。

### 1.1 三个角色各自负责什么？

从用户能看到的界面往里看，可以用三个问题区分这三个角色。

| 角色                  | 要回答的问题                       | 主要职责                                           |
| :-------------------- | :--------------------------------- | :------------------------------------------------- |
| View（视图）          | 用户看到了什么，做了什么？         | 显示内容，接收输入，把用户操作交给 ViewModel       |
| ViewModel（视图模型） | 用户操作后，页面应该进入什么状态？ | 处理操作，调用 Model，向 View 提供可观察的页面状态 |
| Model（模型）         | 业务上能做什么，结果是什么？       | 定义业务数据和规则，提供获取、更新和保存数据的能力 |

### 1.2 View、ViewModel 和 Model 之间如何依赖？

如果 A 要调用 B 的方法或读取 B 的属性，我们就说 A 依赖 B。下图展示了 [MVVM 中常见的依赖关系](https://learn.microsoft.com/zh-cn/dotnet/architecture/maui/mvvm#the-mvvm-pattern)，箭头从使用方指向它依赖的一方。

```mermaid
flowchart LR
    V["View"] -->|依赖| VM["ViewModel"]
    VM -->|依赖| M["Model"]
```

- **View 依赖 ViewModel**。View 需要知道可以调用哪些操作、可以读取哪些状态。ViewModel 无需知道操作来自哪个控件。
- **ViewModel 依赖 Model**。ViewModel 需要知道可以执行哪些业务操作、会得到什么结果。Model 无需知道哪个页面会用到这些结果。

### 1.3 View、ViewModel 和 Model 如何交互？

下图展示了一次表单提交的过程。实线表示调用，虚线表示返回结果或通知状态变化。

```mermaid
flowchart LR
    subgraph UI["界面层"]
        V["View · 表单、按钮、键盘"]
        VM["ViewModel · 提交规则与页面状态"]
        V -->|提交表单| VM
        VM -.->|可观察的页面状态| V
    end
    subgraph M["Model · 业务与数据"]
        R["Repository · 提供业务数据"]
        S["API 客户端 / 本地存储"]
        R -->|请求或读写| S
        S -.->|响应或记录| R
    end
    VM -->|调用业务操作| R
    R -.->|业务结果| VM
```

一次表单提交会经历以下四步。

1. **View → ViewModel**。用户提交表单，View 把表单内容交给 ViewModel。
2. **ViewModel → Model**。ViewModel 确认允许提交后，将页面状态改为「提交中」，再调用 Model 中的仓储（Repository）。此时 View 就能显示等待提示。
3. **Model → ViewModel**。仓储按需发起网络请求或读写本地数据，将业务结果返回给 ViewModel。
4. **ViewModel → View**。ViewModel 根据结果将页面状态改为「提交成功」或「提交失败」，View 再次刷新界面。

### 1.4 View 如何订阅页面状态、同步输入值？

ViewModel 公开可观察的页面状态，View 订阅它。状态变化时，View 就能更新界面。常见的实现方式有以下几种。

| 方式                                                                               | View 如何响应状态变化？                                      |
| :--------------------------------------------------------------------------------- | :----------------------------------------------------------- |
| 回调函数                                                                           | View 注册刷新函数，状态变化时由发布方调用并传入新状态。      |
| [观察者模式](https://api.flutter.dev/flutter/foundation/ChangeNotifier-class.html) | 多个观察者可以分别注册监听器，收到通知后各自读取状态并更新。 |
| 数据绑定                                                                           | View 将控件属性绑定到状态字段，框架在字段变化时更新控件。    |
| [响应式数据流](https://developer.android.com/develop/ui/compose/state)             | View 订阅 ViewModel 发布的状态流，收到新值后刷新界面。       |
| 声明式 UI 的状态观察                                                               | 框架跟踪界面读取的状态，状态变化时重新计算受影响的界面。     |

这些方式可以组合使用。下面用回调函数演示 View 如何建立和取消订阅。

```text
View 开始显示时：
    订阅 = viewModel.state.subscribe(新状态 => 刷新界面(新状态))

View 停止显示时：
    订阅.cancel()
```

这里约定 `subscribe` 注册时立即把当前状态传给刷新函数，之后每次状态变化再调用它。界面框架也可以代为管理订阅。

订阅解决了状态变化后如何更新界面的问题。反过来，用户修改输入框时，新值怎样传给 ViewModel？

- **[单向数据流](https://developer.android.com/develop/ui/compose/architecture)**。View 把输入变化作为事件传给 ViewModel。ViewModel 更新状态，View 再根据新状态显示文本。
- **[双向绑定](https://developer.android.com/topic/libraries/data-binding/two-way)**。输入框与 ViewModel 的可写字段绑定。用户编辑文本时，框架把新值写回字段。字段被程序修改时，框架也会更新输入框。

两者可以在同一页面中配合使用。输入框通过双向绑定同步文本，提交进度仍由 ViewModel 统一更新，View 只读取并显示进度。

## 2. 多个页面怎样共享同一份数据

小明登录成功后，App 关闭登录页，进入首页。首页显示「你好，小明」。小明再点开个人中心，头像旁边也显示着他的名字。

如果登录成功后只把用户信息保存在登录页的 ViewModel 里，等登录页和它的 ViewModel 一起销毁，首页和个人中心又该去哪里找「小明」？

### 2.1 「正在登录」和「谁已登录」分别由谁管理？

登录页的 ViewModel 需要知道请求是否还在进行，才能决定要不要禁用登录按钮。首页和个人中心关心的是当前登录的用户是谁。**登录页关闭后，其他页面仍然需要这份用户信息，可以把它放在整个 App 共享的认证仓储（AuthRepository）里。**

沿着图中的箭头看，登录页只需发起一次登录，首页和个人中心就能从同一个仓储读到当前用户。

```mermaid
flowchart LR
    L["登录页 ViewModel"] -->|调用 login| R["AuthRepository · 当前用户"]
    R -->|当前用户| H["首页 ViewModel"]
    R -->|当前用户| P["个人中心 ViewModel"]
    H -->|你好，小明| HV["首页 View"]
    P -->|账号名称：小明| PV["个人中心 View"]
```

登录成功时，仓储把当前用户更新为「小明」。首页和个人中心的 ViewModel 订阅这份数据时，仓储会先把当前值交给它们。这样，即使小明登录了很久才第一次打开个人中心，页面也能显示他的名字。

再试着从个人中心退出登录。仓储把当前用户清空，仍在订阅的首页就会收到通知，把「你好，小明」换成「请登录」。如果首页在离开时取消了订阅，回来时重新订阅，也能读到最新的登录状态。

### 2.2 关闭登录页后，哪些状态还要保留？

假设小明输错了密码，看到错误提示后关掉登录页。下次打开时，他应该看到一张空白表单，上一次的错误提示也应该消失。为什么同样是关闭登录页，错误提示可以丢掉，登录成功后的用户信息却要保留？关键在于每份数据要用到什么时候。

| 状态                       | 由谁管理              | 关闭登录页后怎么处理        |
| :------------------------- | :-------------------- | :-------------------------- |
| 账号和密码输入框里的内容   | 登录页 View           | 随表单一起清除              |
| 是否正在登录、密码错误提示 | 登录页 ViewModel      | 随页面级 ViewModel 一起释放 |
| 当前登录的用户             | 应用级 AuthRepository | 保留到退出登录或会话失效    |

如果小明在请求返回前就关掉了登录页呢？假设按下「返回」就表示放弃这次登录，登录页的 ViewModel 可以在收到返回操作时通知仓储取消本次登录。仓储收到响应时，如果发现这次登录已取消，就跳过会话保存和用户更新。否则，即使登录页已经关闭，迟到的成功响应仍可能让首页显示「你好，小明」。

### 2.3 密码登录和短信登录共用的规则放在哪里？

假设这个 App 用来管理家庭设备。小明可以用密码登录，也可以用短信验证码登录。无论他用哪种方式，登录后都要决定先打开哪个家庭。

如果小明只加入了一个家庭，就直接进入这个家庭。如果他加入了多个家庭，还要看上次选择的家庭是否仍可访问。把这段判断分别写进两个登录页的 ViewModel，以后调整规则时就得改两处。

这时可以把「登录后进入哪个家庭」提取成一个用例（Use Case）。两个 ViewModel 调用同一个用例，根据返回结果打开对应的家庭或显示家庭选择页。第 7 章会展开这条规则和它的测试方法。

回到最初的登录页，**登录进度由页面自己管理，当前用户由仓储共享，多个登录入口共用的业务判断可以提取成用例。** 接下来先实现最基本的密码登录，看看一次提交如何改变页面状态。

## 3. 用 MVVM 实现登录页

现在把开头的表单具体化。登录页有账号、密码两个输入框，用户既能点「登录」，也能按密码框键盘上的「完成」。两个入口共用一次登录流程。输错密码后，输入要保留，按钮要恢复，用户改完密码就能重试。

把第 1.3 节图中的仓储和数据源合起来，用一个 Model 表示。沿实线看谁发起请求，沿虚线看登录结果怎样回到表单。

```mermaid
flowchart LR
    V["View<br/>登录表单"] -->|提交账号和密码| VM["ViewModel<br/>登录进度"]
    VM -->|调用 login| R["Model<br/>请求登录"]
    R -.->|用户或失败原因| VM
    VM -.->|页面状态| V
```

图里有两次含义不同的转换。仓储把接口错误码转换成「凭据无效」，ViewModel 再据此结束等待，允许用户重试。判断一条规则放在哪里，可以先问，**如果把按钮换成键盘上的「完成」，这条规则还成立吗？**

| 需求                                         | 放在哪里       | 原因                             |
| :------------------------------------------- | :------------- | :------------------------------- |
| 点眼睛图标切换密码可见性                     | View           | 只影响输入框如何显示             |
| 按钮和键盘都能提交，但同一时间只允许一个请求 | ViewModel      | 两个入口要遵守同一条提交规则     |
| 把「凭据无效」翻译成用户当前语言             | View           | 需要界面所在的语言环境           |
| 将服务端的错误码转换为「凭据无效」           | Repository     | 由数据层处理接口协议             |
| 登录成功后，其他页面也能读到当前用户         | 应用级会话状态 | 退出登录页后，用户的会话仍然存在 |

三个示例都在提交时读取账号和密码，因此输入草稿留在 View。为了看清状态变化，示例先用欢迎语替换表单。需要跨页面共享登录态时，可以让根视图或路由观察会话状态。

下面的 iOS、Android 和 Flutter 示例都用本地仓储模拟 600 毫秒的等待，约定 `demo / mvvm` 登录成功，账号 `offline` 模拟服务不可用，其余输入按凭据无效处理。可以直接选熟悉的平台阅读。第 4 章会以 Flutter 为例，演示如何单独测试 ViewModel。

阅读代码时，可以先对照下表找出每个示例中的登录状态。比如输错密码后，三个示例都会结束等待、显示错误并允许重试。

| 检查点     | iOS `model.phase` | Android `model.state.value`  | Flutter `loginControllerProvider`       |
| :--------- | :---------------- | :--------------------------- | :-------------------------------------- |
| 初始       | `.idle`           | `LoginUiState.Idle`          | `AsyncData(null)`                       |
| 等待结果   | `.submitting`     | `LoginUiState.Submitting`    | `AsyncLoading`                          |
| 凭据无效   | `.rejected`       | `LoginUiState.Rejected`      | `AsyncError(LoginError.rejected, …)`    |
| 服务不可用 | `.unavailable`    | `LoginUiState.Unavailable`   | `AsyncError(LoginError.unavailable, …)` |
| 登录成功   | `.success(user)`  | `LoginUiState.Success(user)` | `AsyncData(user)`                       |

下面每节都按 Model、ViewModel、View 的顺序展开。对照表中同一列，就能跟踪一次提交从等待到成功或失败的过程。

### 3.1 iOS（SwiftUI）

在 SwiftUI 里，密码框的「完成」和登录按钮都调用 `submit()`。登录阶段一变，SwiftUI 就能根据新值更新表单。

新建一个最低部署版本为 iOS 16 的 SwiftUI App。把本节的三段代码依次放进 `LoginView.swift`，在 App 的 `WindowGroup` 中用 `LoginView()` 替换模板的 `ContentView()`。

#### 3.1.1 Model 用协议隔离登录实现

这里用 `async throws` 表达异步登录。成功返回 `User`，两种预期失败用 `LoginError` 区分。

```swift
import Foundation
import SwiftUI
import Combine

struct User: Sendable {
    let name: String
}

enum LoginError: Error {
    case rejected, unavailable
}

protocol AuthRepository: Sendable {
    func login(account: String, password: String) async throws -> User
}

struct DemoAuthRepository: AuthRepository {
    func login(account: String, password: String) async throws -> User {
        try await Task.sleep(for: .milliseconds(600))
        if account == "offline" { throw LoginError.unavailable }
        guard account == "demo", password == "mvvm" else {
            throw LoginError.rejected
        }
        return User(name: "小明")
    }
}
```

仓储将账号或密码错误表示为 `LoginError.rejected`。至于用户此时能否再试一次，由接收这个结果的 ViewModel 决定。

#### 3.1.2 ViewModel 用枚举表示互斥的阶段

Swift 枚举的关联值很适合这里的成功状态。只有 `.success` 携带 `User`，其余阶段都不用额外维护一个可选用户字段。

```swift
enum LoginPhase {
    case idle, submitting, rejected, unavailable
    case success(User)

    var isSubmitting: Bool {
        if case .submitting = self { return true }
        return false
    }
}

@MainActor
final class LoginViewModel: ObservableObject {
    @Published private(set) var phase: LoginPhase = .idle
    private let repository: any AuthRepository
    private var request: Task<Void, Never>?

    init(repository: any AuthRepository) {
        self.repository = repository
    }

    func submit(account: String, password: String) {
        guard !phase.isSubmitting else { return }
        if case .success = phase { return }
        phase = .submitting

        request = Task {
            do {
                let user = try await repository.login(
                    account: account.trimmingCharacters(in: .whitespacesAndNewlines),
                    password: password
                )
                try Task.checkCancellation()
                phase = .success(user)
            } catch is CancellationError {
                phase = .idle
            } catch LoginError.rejected {
                phase = .rejected
            } catch {
                phase = .unavailable
            }
            request = nil
        }
    }

    func cancel() {
        request?.cancel()
    }
}
```

`@MainActor` 让两个提交入口在主执行器上依次检查阶段。第一次调用在创建 `Task` 前就写入 `.submitting`，第二次调用会在 `guard` 处返回，也就不会覆盖正在执行的任务。`private(set)` 允许 View 读取阶段，只有 ViewModel 能修改它。

#### 3.1.3 View 让密码框和按钮共用提交方法

密码框的 [`onSubmit`](https://developer.apple.com/documentation/swiftui/view/onsubmit%28of%3A_%3A%29) 和按钮共用下面的 `submit`。按钮文字和整个表单的 `disabled` 修饰符则读取同一个 `model.phase.isSubmitting`。

```swift
struct LoginView: View {
    @StateObject private var model = LoginViewModel(
        repository: DemoAuthRepository()
    )
    @State private var account = ""
    @State private var password = ""

    private func submit() {
        model.submit(account: account, password: password)
    }

    var body: some View {
        Form {
            if case let .success(user) = model.phase {
                Text("你好，\(user.name)")
            } else {
                TextField("账号", text: $account)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                SecureField("密码", text: $password)
                    .submitLabel(.done)
                    .onSubmit { submit() }
                Button(model.phase.isSubmitting ? "登录中…" : "登录") {
                    submit()
                }
                switch model.phase {
                case .rejected:
                    Text("账号或密码错误")
                case .unavailable:
                    Text("服务暂不可用，请稍后重试")
                default:
                    EmptyView()
                }
            }
        }
        .disabled(model.phase.isSubmitting)
        .onDisappear { model.cancel() }
    }
}
```

`$account` 让输入框读写本地的 `@State`。登录阶段则由 ViewModel 通过 `@Published` 对外发布。两种机制可以同时出现在一个页面里。

这里由登录页创建并持有 ViewModel，因此使用 [`@StateObject`](https://developer.apple.com/documentation/swiftui/stateobject)。只要视图的身份保持不变，SwiftUI 重新计算 `body` 时就能沿用同一个对象。如果父视图已经持有这个对象，子视图可以通过 `@ObservedObject` 接收它。

本例选择在页面消失时调用 `cancel()`。演示仓储的 `Task.sleep` 响应取消后会抛出 `CancellationError`，ViewModel 将阶段恢复为 `.idle`。如果页面仍然可见但密码输错，阶段会变成 `.rejected`，输入框和按钮自动恢复可用。

### 3.2 Android（Jetpack Compose）

在 Compose 里，ViewModel 通过 `StateFlow` 提供当前阶段。`LoginRoute` 订阅状态，`LoginScreen` 根据状态显示表单，并把按钮和键盘事件交给同一个回调。

使用启用了 Compose 和 Material 3 的 Kotlin 工程。确认应用模块已引入 `androidx.lifecycle:lifecycle-viewmodel-compose:2.9.4`、`androidx.lifecycle:lifecycle-runtime-compose:2.9.4` 和 `org.jetbrains.kotlinx:kotlinx-coroutines-android:1.10.1`。将本节的三段代码依次放在 `LoginScreen.kt` 的包声明之后，在 `MainActivity` 的 `setContent` 中调用 `LoginRoute()`。

#### 3.2.1 Model 用挂起函数提供登录能力

Kotlin 示例用返回值表达三种结果，调用方可以用 `when` 逐一处理。

```kotlin
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class User(val name: String)

sealed interface LoginResult {
    data class Accepted(val user: User) : LoginResult
    data object Rejected : LoginResult
    data object Unavailable : LoginResult
}

interface AuthRepository {
    suspend fun login(account: String, password: String): LoginResult
}

class DemoAuthRepository : AuthRepository {
    override suspend fun login(account: String, password: String): LoginResult {
        delay(600)
        return when {
            account == "offline" -> LoginResult.Unavailable
            account == "demo" && password == "mvvm" ->
                LoginResult.Accepted(User("小明"))
            else -> LoginResult.Rejected
        }
    }
}
```

这里用密封接口列举仓储可能返回的结果。仓储只知道登录结果，页面刚打开的 `Idle` 和等待结果的 `Submitting` 由 ViewModel 管理。

#### 3.2.2 ViewModel 对外暴露只读 StateFlow

`LoginResult` 只描述仓储的结果。为了表示初始和等待阶段，ViewModel 还需要 `LoginUiState`。

```kotlin
sealed interface LoginUiState {
    data object Idle : LoginUiState
    data object Submitting : LoginUiState
    data object Rejected : LoginUiState
    data object Unavailable : LoginUiState
    data class Success(val user: User) : LoginUiState
}

class LoginViewModel(private val repository: AuthRepository) : ViewModel() {
    private val _state = MutableStateFlow<LoginUiState>(LoginUiState.Idle)
    val state = _state.asStateFlow()

    fun submit(account: String, password: String) {
        val current = _state.value
        if (current == LoginUiState.Submitting || current is LoginUiState.Success) return

        _state.value = LoginUiState.Submitting
        viewModelScope.launch {
            val result = repository.login(account.trim(), password)
            _state.value = when (result) {
                is LoginResult.Accepted -> LoginUiState.Success(result.user)
                LoginResult.Rejected -> LoginUiState.Rejected
                LoginResult.Unavailable -> LoginUiState.Unavailable
            }
        }
    }
}
```

按钮和软键盘都在主线程调用 `submit()`。它先同步更新 `_state`，再启动协程。View 只能读取 `state`。接入网络时，仓储要把预期的网络故障转换成 `Unavailable`，同时让协程取消正常传播。

#### 3.2.3 View 拆成 LoginRoute 和 LoginScreen

把订阅状态的代码放在 `LoginRoute`，就能让 `LoginScreen` 专注于渲染。注意密码框的 [`KeyboardActions.onDone`](https://developer.android.com/reference/kotlin/androidx/compose/foundation/text/KeyboardActions) 和按钮的 `onClick` 怎样共用 `onSubmit`。

```kotlin
@Composable
fun LoginRoute() {
    val model = viewModel { LoginViewModel(DemoAuthRepository()) }
    val state by model.state.collectAsStateWithLifecycle()
    var account by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }

    LoginScreen(
        state = state,
        account = account,
        password = password,
        onAccountChange = { account = it },
        onPasswordChange = { password = it },
        onSubmit = { model.submit(account, password) }
    )
}

@Composable
fun LoginScreen(
    state: LoginUiState,
    account: String,
    password: String,
    onAccountChange: (String) -> Unit,
    onPasswordChange: (String) -> Unit,
    onSubmit: () -> Unit
) {
    if (state is LoginUiState.Success) {
        Text("你好，${state.user.name}", modifier = Modifier.safeDrawingPadding())
        return
    }

    val busy = state == LoginUiState.Submitting
    Column(Modifier.safeDrawingPadding()) {
        OutlinedTextField(
            value = account,
            onValueChange = onAccountChange,
            label = { Text("账号") },
            enabled = !busy,
            singleLine = true
        )
        OutlinedTextField(
            value = password,
            onValueChange = onPasswordChange,
            label = { Text("密码") },
            visualTransformation = PasswordVisualTransformation(),
            keyboardOptions = KeyboardOptions(
                keyboardType = KeyboardType.Password,
                imeAction = ImeAction.Done
            ),
            keyboardActions = KeyboardActions(onDone = { onSubmit() }),
            enabled = !busy,
            singleLine = true
        )
        Button(onClick = onSubmit, enabled = !busy) {
            Text(if (busy) "登录中…" else "登录")
        }
        when (state) {
            LoginUiState.Rejected -> Text("账号或密码错误")
            LoginUiState.Unavailable -> Text("服务暂不可用，请稍后重试")
            else -> Unit
        }
    }
}
```

`LoginRoute` 用 [`collectAsStateWithLifecycle()`](https://developer.android.com/develop/ui/compose/state) 按生命周期收集状态。`LoginScreen` 只接收当前值和回调。想预览密码错误的界面，直接传入 `LoginUiState.Rejected` 就行，无需等待请求。

输错密码后，`Rejected` 让 `busy` 变为 `false`，表单恢复可用。`remember` 让输入内容在这次重组后仍然保留。Activity 重建时，`remember` 中的输入会重置。页面的 ViewModel 在配置变化时可以继续存在，因此旋转屏幕后可能看到错误提示还在，输入框却已清空。业务上若需要保留账号，可以单独为账号使用 `rememberSaveable`，密码仍留在当前表单内。

想继续看状态订阅与事件处理，可以参考 [Android 界面层指南](https://developer.android.com/topic/architecture/ui-layer)。第 5.4 节会用登录失败的例子说明如何集中处理状态变化，对应的实现可参考 [Orbit MVI 的 intent 与 reduce 示例](https://orbit-mvi.org/Core/)。

### 3.3 Flutter（Riverpod）

Flutter 示例采用 Riverpod 3.x 的代码生成方式。在 Flutter 项目里添加下面的依赖，然后把本节的前三段 Dart 代码依次放进 `lib/login.dart`。

```bash
flutter pub add flutter_riverpod:3.5.0 riverpod_annotation:4.0.8
flutter pub add --dev riverpod_generator:4.0.10 build_runner:2.17.1
```

`riverpod_annotation` 提供注解，`riverpod_generator` 根据注解生成仓储和 Controller 对应的 Provider。第 3.3.4 节会生成 `login.g.dart` 并接入应用入口。

#### 3.3.1 Model 负责返回用户或失败原因

先定义仓储接口，再用延迟和固定输入模拟登录。`login()` 成功时返回用户，失败时抛出异常。它无需知道页面上有哪些控件。

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

part 'login.g.dart';

class User {
  const User(this.name);
  final String name;
}

enum LoginError implements Exception { rejected, unavailable }

abstract interface class AuthRepository {
  Future<User> login(String account, String password);
}

class DemoAuthRepository implements AuthRepository {
  @override
  Future<User> login(String account, String password) async {
    await Future<void>.delayed(const Duration(milliseconds: 600));
    if (account == 'offline') throw LoginError.unavailable;
    if (account != 'demo' || password != 'mvvm') {
      throw LoginError.rejected;
    }
    return const User('小明');
  }
}

@Riverpod(keepAlive: true)
AuthRepository authRepository(Ref ref) => DemoAuthRepository();
```

`authRepositoryProvider` 由代码生成器创建。登录时 Controller 从它取得仓储，测试时可以替换成一个能记录调用次数的实现。

#### 3.3.2 ViewModel 用 AsyncValue 表示提交过程

`LoginController` 承担 ViewModel 的职责，用 `AsyncValue<User?>` 表示登录进度。刚打开表单时是 `AsyncData(null)`，提交后是 `AsyncLoading`，成功后是 `AsyncData(user)`，失败时由 `AsyncError` 携带原因。

```dart
@riverpod
class LoginController extends _$LoginController {
  @override
  FutureOr<User?> build() => null;

  Future<void> submit(String account, String password) async {
    if (state.isLoading || state.asData?.value != null) return;

    final repository = ref.read(authRepositoryProvider);

    state = const AsyncLoading();
    final result = await AsyncValue.guard(
      () => repository.login(account.trim(), password),
    );
    if (ref.mounted) state = result;
  }
}
```

第一次提交会在 `await` 之前写入 `AsyncLoading`。即使按钮还没变灰，第二次提交也会因为 `state.isLoading` 为真而直接返回。

`AsyncValue.guard` 负责把异步结果包装成 `AsyncData` 或 `AsyncError`。请求返回时，先通过 [`ref.mounted`](https://pub.dev/documentation/riverpod/latest/riverpod/Ref/mounted.html) 检查 Provider 是否仍然有效。如果它已销毁，就忽略迟到的结果。这里并没有取消底层请求。

#### 3.3.3 View 订阅状态，按钮和键盘共用 submit

页面用 `ref.watch` 订阅登录进度。密码框的 `onSubmitted` 和按钮的 `onPressed` 都调用下面的 `submit()`，由它读取同一个 Controller。

```dart
class LoginPage extends ConsumerStatefulWidget {
  const LoginPage({super.key});

  @override
  ConsumerState<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends ConsumerState<LoginPage> {
  String account = '';
  String password = '';

  void submit() {
    ref.read(loginControllerProvider.notifier).submit(account, password);
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(loginControllerProvider);
    final user = state.asData?.value;
    final busy = state.isLoading;

    return Scaffold(
      body: SafeArea(
        child: user != null
            ? Center(child: Text('你好，${user.name}'))
            : ListView(
                children: [
                  TextField(
                    enabled: !busy,
                    decoration: const InputDecoration(labelText: '账号'),
                    textInputAction: TextInputAction.next,
                    onChanged: (value) => account = value,
                  ),
                  TextField(
                    enabled: !busy,
                    obscureText: true,
                    decoration: const InputDecoration(labelText: '密码'),
                    textInputAction: TextInputAction.done,
                    onChanged: (value) => password = value,
                    onSubmitted: (_) => submit(),
                  ),
                  FilledButton(
                    onPressed: busy ? null : submit,
                    child: Text(busy ? '登录中…' : '登录'),
                  ),
                  if (!busy && state.hasError)
                    Text(state.error == LoginError.rejected
                        ? '账号或密码错误'
                        : '服务暂不可用，请稍后重试'),
                ],
              ),
      ),
    );
  }
}
```

这里用到了 [Riverpod 的两种读取方式](https://riverpod.dev/docs/concepts2/refs)。`ref.watch(loginControllerProvider)` 让页面随状态变化重新构建，`ref.read(loginControllerProvider.notifier)` 只在用户提交时取得 Controller。界面重建不会再次登录。

注意行内提示的判断条件。重试时，异步状态可能保留上一次的错误。用 `!busy && state.hasError`，就能在新请求开始时立即隐藏旧错误。请求失败后，`busy` 变为 `false`，输入框和按钮也一起恢复可用。若要在错误出现时弹出一次 `SnackBar`，可以用 `ref.listen` 监听状态变化。

#### 3.3.4 生成 Provider 并启动登录页

用下面的代码替换 `lib/main.dart`。根节点的 `ProviderScope` 为登录页提供共享的 Provider 容器。

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'login.dart';

void main() {
  runApp(const ProviderScope(child: MaterialApp(home: LoginPage())));
}
```

在项目根目录执行以下命令。

```bash
dart run build_runner build
flutter run
```

生成的 `lib/login.g.dart` 包含 `authRepositoryProvider` 和 `loginControllerProvider`。启动后，先用 `demo / wrong` 从键盘提交，再用 `demo / mvvm` 点按钮重试，两个入口会共用同一份登录进度。

如果想把示例拆成多个文件，可以对照 [Flutter 应用架构指南](https://docs.flutter.dev/app-architecture/guide) 和 [Flutter 架构案例](https://docs.flutter.dev/app-architecture/case-study) 中的项目组织方式。

## 4. 为什么 MVVM 更容易测试？

小明输错了密码，按下键盘上的「完成」，紧接着又点了一次「登录」。等页面提示密码错误，他改好密码，再点一次「登录」。

小明两次点击「登录」，为什么第一次应该拦住，第二次却应该放行？**关键在于点击按钮时，上一次请求有没有结束。** 这一章我们就用两项单元测试，分别验证这两种情况。

### 4.1 如果登录逻辑都写在 View 中，如何测试？

回到文章开头，假设提交判断写在按钮和键盘的回调里。要验证两个入口配合得对不对，我们可以打开登录页，输入账号和密码，按下「完成」，再赶在请求返回前点击「登录」。

实际操作时，有两个地方很难把握。

- **点击的时机。** 如果请求返回得很快，等手指点到按钮时，页面可能已经提示密码错误了。这一次测到的其实是失败后的重试。
- **判断的依据。** 即使页面一直显示「登录中…」，也可能有两个请求同时在等待。要知道登录方法究竟被调用了几次，还得去看调用记录。

如果能让第一次请求先等一等，直到我们完成第二次提交，再让它返回结果，测试就不需要拼手速了。

### 4.2 将登录逻辑移到 ViewModel 后，有什么变化？

第 3 章把两个入口的提交判断集中到了 ViewModel 的 `submit()` 中。平时由 View 调用这个方法，测试时，我们也可以直接调用它。

再看 `submit()` 的另一端。ViewModel 通过 `AuthRepository` 接口发起登录，只要提供一个实现了相同接口的测试仓储，就能自己决定何时返回结果。

| 要做的事   | 运行 App 时                | 测试 ViewModel 时                       |
| :--------- | :------------------------- | :-------------------------------------- |
| 发起提交   | 点击按钮或按下「完成」     | 直接调用 `submit()`                     |
| 让请求结束 | 等待仓储返回结果           | 让测试仓储返回用户或报告密码错误        |
| 检查结果   | 观察按钮、错误提示和欢迎语 | 读取 ViewModel 的状态，核对仓储调用次数 |

这种做法叫作**单元测试**。这里单独测试的是 ViewModel 的提交规则。我们保留第 3 章的 ViewModel，省去登录页面，再用测试仓储代替原来的演示仓储。

### 4.3 如何模拟登录请求？

第 3 章的演示仓储会在 600 毫秒后自动返回。为了测清楚再次提交的时机，我们把这个固定延迟去掉，让每次请求都等到测试给出结果。

下面用第 3.3 节的 Flutter 项目演示。完成 `login.g.dart` 的生成后，新建 `test/login_test.dart`，先写入下面的测试仓储。重点看每次调用 `login()` 时，`requests` 里多了什么。

```dart
import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import '../lib/login.dart' as app;

class TestAuthRepository implements app.AuthRepository {
  final requests = <Completer<app.User>>[];

  @override
  Future<app.User> login(String account, String password) {
    final request = Completer<app.User>();
    requests.add(request);
    return request.future;
  }
}
```

每次调用 `login()`，仓储都会新建一个 `Completer`，把它记在列表里，再把对应的 `Future` 返回给 ViewModel。此时 ViewModel 还在等待，测试代码却可以继续往下执行。

测试代码读 `requests.length` 就能知道仓储收到了几次调用。对列表中的任意一个请求，调用 `complete()` 可以返回用户，调用 `completeError()` 可以模拟密码错误。只要暂时不调用这两个方法，请求就会一直处于等待中。

### 4.4 如何测试防止重复提交？

先测小明连按两次的情况。第一次调用 `submit()` 后，先不等它结束，立即再调用一次。此时最关键的检查是 **`requests.length` 仍然等于 1**。

把下面的代码追加到同一个测试文件中。`setUp` 会在每项测试开始前创建一个新的[测试容器](https://riverpod.dev/docs/how_to/testing)，用 `overrideWith` 换入测试仓储。这里用 `container.listen` 保持订阅，避免测试过程中 Provider 因无人监听而被释放。

```dart
void main() {
  late TestAuthRepository repository;
  late ProviderContainer container;
  late app.LoginController model;

  setUp(() {
    repository = TestAuthRepository();
    container = ProviderContainer.test(
      overrides: [
        app.authRepositoryProvider.overrideWith((ref) => repository),
      ],
    );
    container.listen(app.loginControllerProvider, (previous, next) {});
    model = container.read(app.loginControllerProvider.notifier);
  });

  test('请求未结束时，连续提交两次只调用一次仓储', () async {
    final first = model.submit('demo', 'wrong');
    final second = model.submit('demo', 'wrong');

    expect(container.read(app.loginControllerProvider).isLoading, isTrue);
    expect(repository.requests.length, 1);

    repository.requests.first.completeError(app.LoginError.rejected);
    await Future.wait([first, second]);
  });
}
```

为什么可以在两次调用后立刻检查次数？第 3.3.2 节的 `submit()` 在第一次等待前就把状态改成了 `AsyncLoading`，并调用了仓储。第二次提交读到 `isLoading` 为真，直接返回。检查完调用次数，我们才让第一次请求以密码错误结束。

在项目根目录运行这项测试，无需启动 App 或模拟器。

```bash
flutter test test/login_test.dart
```

预期有一项测试通过。还可以做个对照实验，临时去掉 `submit()` 里对 `state.isLoading` 的判断再运行。此时仓储会收到两次调用，次数断言就会失败。恢复判断后，再来看这条规则会不会把正常重试也拦住。

### 4.5 如何测试登录失败后的重试？

这一次，先让仓储报告密码错误，等 ViewModel 处理完失败结果，再用正确密码提交。我们既要确认第二次请求确实发了出去，也要确认 ViewModel 能从错误状态回到等待状态，最后拿到用户。

把下面这项测试放进刚才的 `main()` 中，紧接在第一个 `test(...)` 后面。`setUp` 会重新创建仓储，所以这次仍从零次调用开始。

```dart
  test('密码错误后，修改密码可以再次登录', () async {
    final first = model.submit('demo', 'wrong');
    repository.requests.first.completeError(app.LoginError.rejected);
    await first;
    expect(container.read(app.loginControllerProvider).error,
        app.LoginError.rejected);

    final retry = model.submit('demo', 'mvvm');
    expect(repository.requests.length, 2);
    expect(container.read(app.loginControllerProvider).isLoading, isTrue);

    repository.requests[1].complete(const app.User('小明'));
    await retry;
    expect(container.read(app.loginControllerProvider).requireValue?.name,
        '小明');
  });
```

再次运行 `flutter test test/login_test.dart`，预期两项测试都通过。对照两段代码，看看第二次调用 `submit()` 之前发生了什么。

| 第二次提交的时机                               | ViewModel 如何处理 | 仓储累计收到的调用 |
| :--------------------------------------------- | :----------------- | :----------------- |
| 第一次请求仍在等待                             | 忽略重复提交       | 1 次               |
| `await first` 已结束，ViewModel 已收到密码错误 | 接受重试           | 2 次               |

这两项测试都没有创建登录页。**ViewModel 提供了可以直接调用的提交方法和可以读取的状态，仓储接口让测试能够控制请求何时结束。** 有了这两个条件，我们就能稳定地验证开头那条提交规则。

还有一件事需要回到界面上确认。用键盘提交 `demo / wrong`，看到错误提示后，检查输入框能否编辑、按钮能否点击。再把密码改成 `mvvm`，点击「登录」，确认旧提示消失，随后出现「你好，小明」。如果两项单元测试都通过了，按钮却依然是灰的，就可以先检查 View 有没有根据最新状态更新按钮。

## 5. MVC、MVP、MVVM 和 MVI 有什么区别？

第 4 章最后留下了一个问题。小明输错密码，页面已经显示「账号或密码错误」，登录按钮却还是灰的。接手这个页面时，你会先去哪里找那行让按钮恢复可用的代码？

答案取决于**登录失败后，谁决定界面该显示什么，又怎样把这个决定告诉界面**。我们用四种写法处理同一次失败，看看这行代码分别落在哪里。

四个例子都用 `AuthRepository.login()` 发起登录，伪代码只展开密码错误这条路径。图中实线表示提交和调用，虚线表示结果或界面更新。

每种模式都有不同实现，下面选取移动端常见的写法。想了解 MVC 和 MVP 的历史及变体，可以参阅 Martin Fowler 的 [GUI Architectures](https://martinfowler.com/eaaDev/uiArchs.html)。

### 5.1 MVC 中的 Controller 如何协调页面与数据？

MVC 是 Model、View、Controller 的缩写。以 iOS 的 [View Controller](https://developer.apple.com/library/archive/featuredarticles/ViewControllerPGforiPhoneOS/index.html) 为例，Controller 可以直接访问它管理的控件。用户点击按钮时，它从输入框读取账号和密码，调用 Model 中的仓储，再根据结果更新控件。

沿着图中返回 View 的虚线看，Controller 知道页面上有一个登录按钮和一个错误标签。

```mermaid
flowchart LR
    V["View"] -->|点击登录| C["Controller"]
    C -->|login| R["AuthRepository"]
    R -.->|凭据无效| C
    C -.->|更新按钮和标签| V
```

在这种写法里，从读取输入到恢复按钮，都可以在 Controller 的同一个方法里找到。

```text
Controller.提交():
    登录按钮.可用 = 否
    错误标签.文字 = ""
    结果 = 等待 仓储.login(账号框.文字, 密码框.文字)

    如果结果是凭据无效:
        登录按钮.可用 = 是
        错误标签.文字 = "账号或密码错误"
```

表单很小时，顺着这几行就能查到按钮有没有恢复。等产品要求把错误提示从标签换成弹窗，负责登录流程的 Controller 也要跟着改。能不能让它只说「显示登录错误」，把怎么显示留给页面？

### 5.2 MVP 如何通过 View 接口操作页面？

MVP 是 Model、View、Presenter 的缩写。这里采用[被动视图（Passive View）](https://martinfowler.com/eaaDev/PassiveScreen.html)的写法。View 读取输入，把账号和密码交给 Presenter。Presenter 负责登录流程，通过双方约定的接口告诉 View 接下来做什么。

图中 Presenter 能调用 `setBusy()` 和 `showError()`，至于页面用了哪些控件，只有 View 知道。

```mermaid
flowchart LR
    V["View"] -->|提交账号和密码| P["Presenter"]
    P -->|login| R["AuthRepository"]
    R -.->|凭据无效| P
    P -.->|调用 View 接口| V
```

把刚才直接修改按钮的代码分到两处，就能看清 Presenter 和 View 的分工。

```text
Presenter.提交(账号, 密码):
    view.setBusy(true)
    view.clearError()
    结果 = 等待 仓储.login(账号, 密码)

    如果结果是凭据无效:
        view.setBusy(false)
        view.showError("账号或密码错误")

View.setBusy(正在登录):
    登录按钮.可用 = 非 正在登录
```

现在把标签换成弹窗，只要改 View 的 `showError()` 实现。测试时还可以用一个记录方法调用的假 View，检查 Presenter 有没有调用 `setBusy(false)`。

代价是 Presenter 需要记得发出每一条指令。假如它只调用了 `showError()`，小明就会看到章首那个灰色按钮。能不能只告诉页面「这次登录失败了」，让页面据此一起更新按钮和错误提示？

### 5.3 MVVM 如何通过状态变化驱动页面更新？

在第 3 章的 MVVM 实现中，ViewModel 公开可观察的页面状态。View 订阅这个状态，自己决定每个控件该怎样显示。

对比上一张图，注意从 ViewModel 回到 View 的虚线。沿这条线传给 View 的是一个登录阶段，例如 `Rejected`。

```mermaid
flowchart LR
    V["View"] -->|提交账号和密码| VM["ViewModel"]
    VM -->|login| R["AuthRepository"]
    R -.->|凭据无效| VM
    VM -.->|发布登录状态| V
```

沿用第 3 章 Android 示例里的状态名，密码错误时，ViewModel 只需要更新一次状态。

```text
ViewModel.提交(账号, 密码):
    state = Submitting
    结果 = 等待 仓储.login(账号, 密码)

    如果结果是凭据无效:
        state = Rejected

View 观察到 state 变化时:
    登录按钮.可用 = state != Submitting
    错误标签.文字 = 如果 state == Rejected 则 "账号或密码错误" 否则 ""
```

当状态从 `Submitting` 变成 `Rejected`，同一次刷新就能恢复按钮并显示错误。即使 View 稍后才开始订阅，只要能读到当前状态，也能还原这两个控件的显示。

第 4 章的测试可以直接检查 ViewModel 是否进入了失败状态。至于按钮是否真的恢复，还要检查 View 对这个状态的处理。

如果以后再加上验证码倒计时和短信重发，多个回调都可能修改页面状态。到那时，怎样看清每次状态变化的原因？

### 5.4 MVI 如何通过单向数据流管理状态变化？

MVI 是 Model、View、Intent 的缩写。在这个例子里，Model 用状态描述登录页，View 根据状态显示界面，Intent 表示用户想做的事。点击「登录」和按下键盘上的「完成」都表达同一个意图 `Submit`。仓储随后返回的凭据无效，则是这次操作产生的结果 `LoginRejected`。

下面采用一种常见写法，把意图和请求结果都作为事件交给处理函数。处理函数决定是否发起请求，状态如何变化由 `reduce` 函数根据当前状态和事件计算。图里有两条路径，一条更新页面状态，另一条执行登录并把结果送回处理函数。

```mermaid
flowchart LR
    V["View"] -->|Submit| H["事件处理函数"]
    H -->|当前状态和事件| D["reduce"]
    D -.->|新状态| S["Model · 登录状态"]
    S -.->|渲染| V
    H -->|login| R["AuthRepository"]
    R -.->|LoginRejected| H
```

沿着这条路径，View 发出意图，处理函数更新状态，View 再根据新状态刷新界面。这就是这里的单向数据流。第 3 章的 MVVM 示例也用到了单向数据流，下面进一步把状态转换集中到 `reduce` 中。

这次把重复提交检查也写出来。重点看收到第二个 `Submit` 时，哪一行阻止了第二次仓储调用。

```text
处理事件(事件):
    如果事件是 Submit 且 state == Submitting:
        直接返回

    state = reduce(state, 事件)
    如果事件是 Submit:
        结果 = 等待 仓储.login(事件.账号, 事件.密码)
        如果结果是凭据无效:
            处理事件(LoginRejected)

reduce(当前状态, 事件):
    如果事件是 Submit:
        返回 Submitting
    如果当前状态是 Submitting 且事件是 LoginRejected:
        返回 Rejected
    返回 当前状态
```

第一次提交先把状态改为 `Submitting`，再等待登录结果。此时再来一次提交，处理函数会在调用仓储前返回。等 `LoginRejected` 到达，`reduce` 算出 `Rejected`，View 就能沿用上一节的显示逻辑。

把规则集中起来后，可以单独测试「提交中收到密码错误，会变成什么状态」。但只测 `reduce` 仍然无法证明仓储只被调用了一次，第 4.4 节的调用次数测试依然有用。对于只有一个提交动作的页面，定义事件和编写处理函数也会增加代码量。

### 5.5 四种架构的横向对比

回到章首的灰色按钮。假设已经确认仓储返回了凭据无效，接下来可以顺着下面的线索排查。表里比较的是前面四个示例。

| 写法 | 谁接收提交   | 密码错误后，先检查什么                                    | 如何验证这一步                           |
| :--- | :----------- | :-------------------------------------------------------- | :--------------------------------------- |
| MVC  | Controller   | 是否重新启用了按钮                                        | 让仓储返回失败，检查按钮属性             |
| MVP  | Presenter    | 是否调用了 `setBusy(false)`                               | 用假 View 记录调用                       |
| MVVM | ViewModel    | 是否发布了 `Rejected`                                     | 读取 ViewModel 的状态                    |
| MVI  | 事件处理函数 | `LoginRejected` 是否让状态从 `Submitting` 变成 `Rejected` | 给 `reduce` 传入旧状态和事件，检查返回值 |

如果 Presenter 已经发出了恢复指令，或者页面已经收到了 `Rejected`，按钮却依然是灰的，下一步就去看 View 怎样处理这条指令或这个状态。

这也解释了为什么第 3.3 节的 `LoginController` 虽然名字里有 Controller，却承担了 ViewModel 的职责。它把登录状态公开给页面，按钮是否可用由页面根据状态决定。

### 5.6 实际开发中应该如何选择？

可以从下一次需求变更想起。假设产品要为登录页增加短信验证码，现有代码中哪一部分最难改、最难测？

- **已有的 MVC 页面只有少量交互。** 如果新增入口可以复用现有提交逻辑，Controller 也容易测试，保留当前结构就能完成需求。
- **页面需要直接操作控件，又想独立测试登录流程。** 如果能用 `setBusy()`、`showError()` 等少数方法描述界面操作，可以采用 MVP，把流程交给 Presenter。
- **多个控件需要随登录进度一起变化。** 如果输入框、按钮、加载动画和错误提示都取决于同一个登录阶段，采用 MVVM 可以让它们共用一份状态。本文的登录页就属于这种情况。
- **多个事件会影响同一条规则。** 比如验证码倒计时结束时，用户正在提交登录，此时能否重新发送验证码？如果类似判断散落在多个回调里，可以借鉴 MVI，把事件和状态转换集中起来测试。

MVVM 和 MVI 也可以一起用。保留 View 观察 ViewModel 的分工，在 ViewModel 内部统一处理意图和状态转换即可。第 3.2 节提到的 [Orbit MVI](https://orbit-mvi.org/Core/) 就展示了怎样在 Android ViewModel 中组织这类逻辑。

对小明的登录页来说，按钮和键盘共用 `submit()`，各个控件根据登录阶段更新，已经能解决重复提交和失败重试的问题。如果手上已有一个 MVC 登录页，想逐步改成这种写法，原来的 Model、接口和数据处理代码能保留多少？

## 6. 接入真实接口后，原来的 Model 和 API 放在哪里？

登录页通过 `AuthRepository.login()` 获取登录结果。演示仓储 `DemoAuthRepository` 在本地等待 600 毫秒，根据输入模拟成功或失败。如果改用网络登录，最先要替换的就是它。只要新仓储仍然返回 `User` 或约定的失败原因，页面上关于提交、失败和重试的代码就可以保留。

### 6.1 从 MVC 迁移，先看哪些代码能保留

假设原来登录页的 Controller 既调用接口，又更新按钮。可以先把一次提交拆成下面几项工作，再决定哪些代码需要移动。

| 原有代码                        | 迁移后的去向         | 登录页里的例子                            |
| :------------------------------ | :------------------- | :---------------------------------------- |
| View 和 Controller 中的控件操作 | View                 | 读取输入、显示错误、设置按钮可用性        |
| Controller 中的提交流程         | ViewModel            | 检查重复提交、调用登录、发布新状态        |
| Model 中的业务数据              | 继续作为数据模型使用 | `User` 描述用户，`AuthToken` 表示会话凭证 |
| API 中的接口定义和解析          | 保留在数据层         | `LoginRequest` 定义地址、参数和响应解析   |
| 散落在 Controller 中的数据处理  | 交给仓储协调         | 调用接口、转换结果、保存会话              |

如果已有的 `LoginAPI` 能正确调用服务端，可以让仓储直接复用它。原来的 Controller 也可以继续接收控件事件，把提交操作交给 ViewModel，再订阅状态来刷新界面。此时，它和控件一起承担 View 的职责。

### 6.2 Repository 和 API 分别解决什么问题？

**API 负责怎样调用某个接口，Repository 负责怎样给调用方提供所需的数据。** 继续用第 3 章的测试账号，看看仓储接入网络后，页面还需要知道哪些细节。

按照[《RESTful API 规范》](/posts/protocol/restful-api-guidelines/)，用 HTTP 状态码判断请求结果，成功正文直接给出数据。下面是「山野笔记」登录演示中的一次请求与响应，只展示和用户资料有关的字段。演示在内存里记录当前用户，不签发真实凭据。

```http
POST /api/v1/auth/login
Content-Type: application/json

{"account":"demo","password":"mvvm"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"userId":"1001","nickname":"小明"}
```

页面只显示「你好，小明」。如果 ViewModel 要从响应中查找 `nickname`，接口字段一改，显示欢迎语的代码也得跟着改。把解析留在请求对象里，ViewModel 就可以一直从 `user.name` 读取昵称。

图中的实线表示调用，虚线表示返回。留意用户资料在哪一步从接口字段变成了页面认识的对象。

```mermaid
flowchart LR
    VM["LoginViewModel"] -->|login| R["RemoteAuthRepository"]
    R -->|LoginRequest| C["ApiClient"]
    C -->|POST| A["登录接口"]
    A -.->|状态码和正文| C
    C -.->|LoginResponseDto| R
    R -.->|用户或失败原因| VM
```

收到 `200` 时，`ApiClient` 把响应正文交给 `LoginRequest.parse()`。仓储将解析结果转换成 `User`，更新当前用户。收到 `401 INVALID_CREDENTIALS` 或 `503 SERVICE_UNAVAILABLE` 时，仓储分别返回「凭据无效」或「服务暂不可用」，当前用户保持不变。

同样的分工也适用于读取用户资料。`UserRepository.getUser(id)` 可以优先返回有效缓存，缓存过期再请求接口。个人中心只需知道拿到了哪个用户。

### 6.3 DTO、Entity 和页面状态有什么区别？

**DTO（数据传输对象）** 对应接口传来的数据。**Entity（业务实体）** 描述业务里有独立身份的对象，比如用 `id` 区分的用户。**页面状态** 则描述当前界面正在做什么。同一个登录响应经过这三步，会逐渐摆脱接口字段的影响。

沿着 `POST /api/v1/auth/login` 的成功响应看，三个对象各自保留了什么？

| 对象                        | 示例                                   | 用途                                   |
| :-------------------------- | :------------------------------------- | :------------------------------------- |
| 传输对象 `LoginResponseDto` | `userId = "1001"`、`nickname = "小明"` | 承接接口响应中的字段                   |
| 业务实体 `User`             | `id = "1001"`、`name = "小明"`         | 在登录页、首页和个人中心表示同一个用户 |
| 页面状态                    | `Success(user)`                        | 告诉 View 登录已经完成，可以显示欢迎语 |

下面用伪代码把接口字段到业务对象的转换分成两步。第一步读懂响应，第二步挑出描述用户所需的数据。

```text
LoginRequest.parse(正文)：
    如果 正文.userId 不是非空字符串，或 正文.nickname 不是字符串：
        报告 ParseError
    返回 LoginResponseDto(正文.userId, 正文.nickname)

toUser(dto)：
    返回 User(id = dto.userId, name = dto.nickname)
```

假如接口将 `nickname` 改名为 `displayName`，可以在解析时把新字段读到原来的 `dto.nickname` 中。其他页面仍然读取 `user.name`。

再看仓储怎样使用这个转换。这里沿用第 3 章中登录页直接显示欢迎语的做法，成功时把用户交给 ViewModel，同时更新第 2 章里多个页面共享的 `currentUser`。

```text
RemoteAuthRepository.login(账号, 密码)：
    结果 = 等待 apiClient.send(LoginRequest(账号, 密码))
    如果 本次登录已取消，结束本次操作
    如果 结果为失败，返回 Failure(转换失败原因(结果.错误))

    user = toUser(结果.数据)
    发布当前用户(user)
    返回 user
```

如果欢迎语由首页显示，登录页只需要知道登录成功。此时仓储仍然先更新 `currentUser`，再返回 `accepted`，登录页的状态简化为 `Success`。这就是[《理解 MVVM 中的 Model》](/posts/architecture/app-mvvm-model/)第 12.5 节中「山野笔记」的做法。

当接口字段和应用需要的数据完全一致时，可以先共用一个数据类。一个值得拆开的时机是产品要求重启后保持登录，这时接口还要提供会话凭据，而页面只需要用户资料。

接入会话恢复时，按接口契约扩展 `LoginResponseDto`，由仓储把凭据交给 `SessionStore`，只把用户资料转换成 `User`。若要求保存成功后才能继续，保存失败就返回 `Failure(SessionSaveFailed)`，不发布当前用户。页面据此提示「无法保存登录信息，请重试」。

### 6.4 按功能组织页面和数据代码

当登录页和注册页都需要用户资料时，可以让它们共用账号仓储，各自管理表单和提交进度。下面沿用[《App 项目规范》](/posts/architecture/app-project-guidelines/)的逻辑目录，只展开登录流程用到的部分。第 3 章各平台的登录页在这里统称为 `LoginView`，表单控件单独放进 `LoginForm`。

```text
├── App/
│   ├── DI/                        创建客户端和仓储，注入各页面
│   └── Routing/                   注册目的地，按会话状态选择入口
├── Features/
│   └── Auth/
│       ├── Data/
│       │   ├── Requests/LoginRequest    登录参数与响应解析
│       │   ├── Models/
│       │   │   ├── LoginResponseDto     接口返回的数据
│       │   │   └── User                 可复用的用户资料
│       │   ├── AuthRepository           约定登录和退出等操作
│       │   └── RemoteAuthRepository     调用接口，更新当前用户
│       ├── Login/
│       │   ├── LoginView
│       │   ├── LoginViewModel
│       │   ├── LoginUiState
│       │   └── Components/LoginForm
│       └── Register/
│           ├── RegisterView
│           └── RegisterViewModel
├── DesignSystem/                  主按钮、输入框和表单模板
├── Navigation/                    入栈、返回和传回结果
├── Services/                      设备能力与第三方服务
└── Infrastructure/
    ├── Network/ApiClient          发送请求，读取状态码、响应头和正文
    └── Storage/                   提供受保护的凭据存储能力
```

登录页关闭时，流程入口释放 `LoginViewModel`，应用仍然持有账号仓储。接入会话恢复后，账号模块在 `Data/` 中用 `SessionStore` 管理会话，具体读写交给 `Infrastructure/Storage/`。

检验这套拆分是否有用，可以看一次需求变更要动哪些代码。改错误提示的位置，找 `LoginView`。改接口字段，找 `LoginRequest.parse()`。如果新增短信登录后，两种登录方式都要执行相同的业务判断，这条规则又该放在哪儿？

## 7. 什么时候值得单独加 Domain 层？

第 2.3 节提到，多个入口共用的规则可以提取成用例。接入真实登录接口之后，怎样判断哪些规则值得独立出来？

**Domain（领域）指应用处理的业务及其规则。** 例如，一个家庭管理应用允许用户加入多个家庭。登录成功后，应该直接打开某个家庭，还是先让用户选择？这个决定与按钮样式和登录接口都没有直接关系。

### 7.1 同一条规则要在几个入口执行？

假设密码登录、短信登录、恢复会话三个入口都要遵守下面的规则。

| 当前账号可访问的家庭               | 登录后的下一步     |
| :--------------------------------- | :----------------- |
| 没有                               | 引导创建或加入家庭 |
| 只有一个                           | 直接进入这个家庭   |
| 有多个，且上次选择的家庭仍可访问   | 回到上次选择的家庭 |
| 有多个，上次未选择或已失去访问权限 | 打开家庭选择页     |

如果把这段判断分别写进三个 ViewModel，产品一旦调整默认家庭的选择方式，就要同时检查三个地方。这里可以提取一个 **UseCase（用例）**，让它接收可访问的家庭 ID 和上次选择的 ID，返回下一步的业务结果。

把这条规则写成伪代码，先看可选家庭的数量，再检查上次的选择是否仍有效。用例只返回一个决定，界面负责呈现。

```text
ResolveHomeUseCase(可访问的家庭, 上次选择的ID):
    如果可访问的家庭为空:
        返回 JoinHome
    如果只有一个可访问的家庭:
        返回 OpenHome(唯一的家庭ID)
    如果上次选择的ID仍在可访问的家庭中:
        返回 OpenHome(上次选择的ID)
    返回 ChooseHome
```

比如，上次进入的是家庭 7，这次只能访问家庭 3 和 5。调用 `ResolveHomeUseCase({3, 5}, 7)` 得到 `ChooseHome`。如果把可访问范围改成只有家庭 3，结果就变为 `OpenHome(3)`。只要替换输入，就能单独测试规则。至于选择页以弹窗还是全屏展示，仍由界面决定。

### 7.2 加一层之后，哪些职责发生了变化？

只有密码登录时，`ViewModel → AuthRepository` 就能完成工作。等多个入口都需要初始化家庭数据，可以由 `LoginUseCase` 协调仓储和选择规则，再把结果交给 ViewModel。

```text
LoginViewModel
└── LoginUseCase
    ├── AuthRepository       获取登录用户
    ├── HomeRepository       获取可访问的家庭和上次选择
    └── ResolveHomeUseCase   决定下一步
```

这张图描述运行时的调用关系。采用依赖倒置的项目可以在领域层定义仓储接口，在数据层实现接口。这样，用例只依赖自己需要的能力。在项目里，只有复杂模块才需要把业务规则、数据实现和界面分别组织到 `Domain/`、`Data/` 和 `Presentation/`。简单模块可以继续使用第 6.4 节的结构。

引入用例的代价是多一层调用和测试。如果 `LoginUseCase` 的全部内容只有 `return repository.login(...)`，ViewModel 直接调用仓储就足够了。等出现需要复用的规则、需要协调的多个数据源，或者值得单独验证的业务决策时，再引入这一层更容易说明它的价值。

## 8. 回到新增的键盘入口

开头的表单共用了请求方法，却把「能否再次提交」留给按钮判断。解决办法是让按钮和键盘都调用同一个 ViewModel 的 `submit()`，由它在发出请求前检查并更新提交进度。**只要第一次请求还没结束，即使按钮没来得及变灰，第二次提交也会被拦住。**

再看输错密码后的重试。Model 返回凭据无效，ViewModel 发布失败状态，View 恢复输入和提交，同时显示错误。**同一个 `busy` 值既让文字变回「登录」，也让按钮重新可点。**

这些改动各有自己的位置。新增键盘入口，View 复用原来的 `submit()`。从演示数据切换到真实接口，替换仓储实现。密码登录、短信登录和恢复会话都要决定进入哪个家庭时，再提取共享的领域用例。

读一段陌生的 MVVM 代码时，可以带着三个问题沿着一次操作往下找。

1. **View** 发出了什么操作，又根据哪个状态显示结果？
2. **ViewModel** 在等待前、成功后、失败后分别发布了什么状态？
3. **Model** 提供了什么数据和业务规则，哪些细节可以留在数据层？

再问一句，页面关闭以后，哪些数据要留给别的页面？这能帮你区分一次提交的进度和整个 App 共享的会话。

想继续练习，可以把示例扩展到两个页面，让首页通过共享仓储显示当前用户，退出登录后再恢复表单。练习时可以先列出页面关闭后仍然要保留的数据，再决定由谁持有。

想深入了解页面状态与控件的分工，可以读 Martin Fowler 的 [Presentation Model](https://martinfowler.com/eaaDev/PresentationModel.html)。理解数据层时，可以对照 [Repository](https://martinfowler.com/eaaCatalog/repository.html) 和 [Data Transfer Object](https://martinfowler.com/eaaCatalog/dataTransferObject.html)，再沿第 6 章的登录请求追踪一次数据转换。

## 9. 引用资源

- [Microsoft Learn · MVVM 模式](https://learn.microsoft.com/zh-cn/dotnet/architecture/maui/mvvm#the-mvvm-pattern)
- [Flutter API · ChangeNotifier 与监听器](https://api.flutter.dev/flutter/foundation/ChangeNotifier-class.html)
- [Android Developers · Compose 状态管理与 collectAsStateWithLifecycle()](https://developer.android.com/develop/ui/compose/state)
- [Android Developers · Compose 中的单向数据流](https://developer.android.com/develop/ui/compose/architecture)
- [Android Developers · 双向数据绑定](https://developer.android.com/topic/libraries/data-binding/two-way)
- [Apple Developer · SwiftUI 的 onSubmit(of:_:)](https://developer.apple.com/documentation/swiftui/view/onsubmit%28of%3A_%3A%29)
- [Apple Developer · SwiftUI 的 StateObject](https://developer.apple.com/documentation/swiftui/stateobject)
- [Android Developers · KeyboardActions 与 onDone](https://developer.android.com/reference/kotlin/androidx/compose/foundation/text/KeyboardActions)
- [Android Developers · 应用架构中的界面层](https://developer.android.com/topic/architecture/ui-layer)
- [Orbit MVI · Core 中的 intent 与 reduce](https://orbit-mvi.org/Core/)
- [Riverpod API · Ref.mounted](https://pub.dev/documentation/riverpod/latest/riverpod/Ref/mounted.html)
- [Riverpod · Refs 与 ref.watch、ref.read](https://riverpod.dev/docs/concepts2/refs)
- [Flutter · 应用架构指南](https://docs.flutter.dev/app-architecture/guide)
- [Flutter · 应用架构案例](https://docs.flutter.dev/app-architecture/case-study)
- [Riverpod · 测试 Provider](https://riverpod.dev/docs/how_to/testing)
- [Martin Fowler · GUI Architectures](https://martinfowler.com/eaaDev/uiArchs.html)
- [Apple · The Role of View Controllers](https://developer.apple.com/library/archive/featuredarticles/ViewControllerPGforiPhoneOS/index.html)
- [Martin Fowler · Passive View](https://martinfowler.com/eaaDev/PassiveScreen.html)
- [RESTful API 规范](/posts/protocol/restful-api-guidelines/)
- [理解 MVVM 中的 Model](/posts/architecture/app-mvvm-model/)
- [App 项目规范](/posts/architecture/app-project-guidelines/)
- [Martin Fowler · Presentation Model](https://martinfowler.com/eaaDev/PresentationModel.html)
- [Martin Fowler · Repository](https://martinfowler.com/eaaCatalog/repository.html)
- [Martin Fowler · Data Transfer Object](https://martinfowler.com/eaaCatalog/dataTransferObject.html)
