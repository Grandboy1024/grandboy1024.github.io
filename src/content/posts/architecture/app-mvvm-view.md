---
title: "理解 MVVM 中的 View：从一张登录设计稿到 App 设计系统"
pubDatetime: 2026-12-17T11:40:00+08:00
description: "拿到一张登录设计稿，怎样写出一个能用的 View？从布局、控件和样式写到交互、状态、生命周期与导航，再用设计系统统一多个页面的体验，动手验证布局和交互。"
tags:
  - architecture
  - mvvm
  - view
---

拿到这张登录页设计稿，你会从哪里开始写？

<iframe title="山野笔记登录页，可用示例账号练习提交、重试和找回密码" src="/demos/app-mvvm-view.html" sandbox="allow-scripts allow-forms" width="390" height="580" style="display:block;width:100%;max-width:390px;margin:1.5rem auto 0;border:0"></iframe>

## 第一部分 从一张设计稿写出登录页

### 1. 写 View 之前，怎样拆解一张设计稿？

动手写代码之前，我会先对照这张登录页设计稿，想清楚三个问题。

1. **界面元素有哪些？** 页面上有标题、账号和密码输入框、登录按钮，还有密码框里的眼睛图标、「忘记密码？」和「注册」两个入口。
2. **这些元素如何布局？** 看它们的大小、位置、间距和对齐方式。比如，两个输入框上下排列，登录按钮和输入框等宽，眼睛图标位于密码框内侧的右端。
3. **每个元素用了什么视觉样式？** 看文字的字号和字重、控件的配色和圆角。比如，页面顶部的「登录」用较大的粗体字，按钮上的「登录」则用白字搭配蓝色背景。

#### 1.1 界面画出来了，用户就能登录了吗？

前面三个问题回答了「登录页长什么样」。接下来，试着站在用户的角度，走一遍登录流程。

填完账号，按键盘上的「下一项」，光标应该移到密码框。输完密码，既可以点「登录」，也可以按键盘上的「完成」。提交后，按钮显示「登录中…」。如果密码输错了，页面要告诉用户哪里出了问题，还要保留刚才的输入，方便修改后重试。

再看设计稿上的「登录」按钮。刚才我们只关心它放在哪里、长什么样。现在还要决定**它响应什么操作、什么时候可以点击、不同状态下显示什么内容**。

#### 1.2 View 具体负责哪些工作？

**View 负责把信息呈现给用户，接收用户的操作，并根据当前状态更新界面。** 在这个例子里，输入框、按钮、提示文字和组织它们的登录页共同构成一个 View。

把设计稿和刚才的操作过程放在一起，就能列出编写这个 View 时要做的工作。

| View 的职责 | 在登录页上要做什么 |
| :--- | :--- |
| 界面布局与视觉呈现 | 选择文本、输入框和按钮等控件，安排位置和大小，设置字体、颜色和圆角 |
| 用户交互与事件处理 | 让登录按钮和键盘上的「完成」触发同一个提交操作 |
| 状态渲染与数据绑定 | 根据登录状态更新按钮文字、可点击状态和输入框的可编辑状态 |
| 输入与焦点管理 | 管理正在编辑的内容，按「下一项」时把焦点移到密码框 |
| 交互反馈与动画 | 登录失败时，在表单内显示错误提示，必要时用动画展开提示区域 |
| 生命周期管理 | 表单刷新时保留输入，页面销毁时释放它创建的输入控制器和焦点节点 |
| 页面导航 | 打开找回密码页，返回后根据重置结果决定是否清空旧密码 |
| 运行环境适配 | 窗口变窄时调整布局，切换主题或语言时更新配色和文案 |

这些工作从用户打开页面的那一刻就开始了。即使用户还没输入一个字，View 也得先把标题、输入框和按钮放到合适的位置。我们就从布局开始。

### 2. 页面布局怎样决定位置和大小？

看登录页里的蓝色按钮。「它排在密码框下方」说的是**位置（Position）**，「它和密码框一样宽」说的是**尺寸（Size）**。确定各个界面元素的位置和尺寸，这个过程就叫作**布局（Layout）**。

#### 2.1 如何确定元素的位置？

先从外往里看。整张表单从上往下排，密码框里的文字和显隐按钮却从左往右排。要说清一个元素放在哪里，先要知道它属于哪个容器，再看它和周围元素的关系。

| 布局概念 | 在登录页上怎么看 |
| :--- | :--- |
| 层级关系 | 密码框里有编辑区和显隐按钮，显隐按钮里又有一个眼睛图标 |
| 排列方向 | 账号框和密码框纵向排列，密码框里的编辑区和显隐按钮横向排列 |
| 对齐方式 | 标题和输入框左对齐，「忘记密码？」靠右，注册入口居中 |
| 控件间距 | 「密码」标签和上方的账号输入框之间留出一段距离，让两组字段更容易区分 |
| 容器内边距 | 密码框左右两侧都留出空间，让文字和显隐按钮与边框保持距离 |

区分这两种留白，可以看距离是从哪里量起的。两个控件之间的距离是**控件间距**，容器边缘到内部内容的距离是**内边距**。

#### 2.2 如何确定元素的尺寸？

同一个控件的宽度和高度可以分别决定。比如，登录按钮的宽度跟着表单变化，高度则由文字和上下内边距撑开。

下面的尺寸统一用**逻辑单位**表示。数值取自这张登录页的设计，实际开发时可按项目的设计规范调整。

| 尺寸的确定方式 | 登录页中的例子 |
| :--- | :--- |
| 固定尺寸 | 眼睛图标的宽和高都是 24 |
| 填满可用空间 | 登录按钮占满表单的内容宽度 |
| 根据内容调整 | 错误提示从一行变成两行时，提示区域随之增高 |
| 占用剩余空间 | 密码框给显隐按钮和间距留好位置后，剩下的宽度归编辑区 |
| 限制最大尺寸 | 表单内容最宽为 440 |

以密码框为例。假设手机上登录页的可用宽度为 390，页面左右各留 24。密码框左右内边距各为 12，显隐按钮占 48，与编辑区相隔 8。留给密码文字的宽度还有多少？

```text
密码框宽度 = 390 − 24 × 2 = 342
编辑区宽度 = 342 − 12 × 2（内边距）− 48（显隐按钮）− 8（控件间距）= 262
```

换到可用宽度为 360 的手机上，其他尺寸保持不变，编辑区的宽度就从 262 变成了 232。密码很长时，文字可以跟随光标水平滚动，显隐按钮仍然可见。错误提示则需要让用户读完整句话，所以宽度不够时，文字会换行，提示区域向下延伸。

#### 2.3 什么是布局约束？

每换一种屏幕尺寸，都要自己重算编辑区的宽度吗？如果错误提示多了一行，还要手动调整登录按钮的位置吗？

**布局约束就是界面元素的位置和尺寸需要满足的条件。** 以登录按钮为例，让它与输入框等宽，排在提示区域下方，并与提示保持一定间距。这样，页面可用宽度减小时，按钮跟着输入框变窄。提示区域增高时，按钮也会随之下移。

现在打开[登录页演示](/demos/app-mvvm-view.html)，用预填的账号和密码点一次「登录」。你会看到，密码框留在原处，下面多了一行「账号或密码错误」，登录按钮随之下移。

这就是布局规则起作用的地方。我们只需说明元素之间的位置和尺寸关系，布局系统就能在内容变化时重新安排它们。接下来再看，同样是一行文字，「密码」和「忘记密码？」为什么要用不同的控件？

> **参考文档**
>
> - [iOS · Auto Layout](https://developer.apple.com/library/archive/documentation/UserExperience/Conceptual/AutolayoutPG/AnatomyofaConstraint.html)
> - [Android · ConstraintLayout](https://developer.android.com/develop/ui/views/layout/constraint-layout)
> - [Flutter · 布局约束](https://docs.flutter.dev/ui/layout/constraints)

### 3. UI 元素怎样对应到系统控件？

密码框上方的「密码」和下方的「忘记密码？」都是文字。前者告诉用户该填什么，用文本标签就够了。后者要让用户点击后进入找回密码页，适合用文字按钮。

**选控件时，先看这个元素要做什么。** 下面每类控件在各平台只列一个常用示例，点击控件名可查看官方文档。

#### 3.1 用什么容器组织页面？

上一章确定了元素之间的位置关系。现在可以按排列方式选择容器，先安排整张表单，再处理局部布局。

| 登录页上的布局 | iOS · UIKit | Android · Views | Flutter |
| :--- | :--- | :--- | :--- |
| 把标题叠放在山景背景上 | [UIView](https://developer.apple.com/documentation/uikit/uiview) | [FrameLayout](https://developer.android.com/reference/android/widget/FrameLayout) | [Stack](https://api.flutter.dev/flutter/widgets/Stack-class.html) |
| 纵向排列账号框、密码框和登录按钮 | [UIStackView](https://developer.apple.com/documentation/uikit/uistackview) | [LinearLayout](https://developer.android.com/reference/android/widget/LinearLayout) | [Column](https://api.flutter.dev/flutter/widgets/Column-class.html) |
| 键盘弹出后允许整张表单上下滚动 | [UIScrollView](https://developer.apple.com/documentation/uikit/uiscrollview) | [ScrollView](https://developer.android.com/reference/android/widget/ScrollView) | [SingleChildScrollView](https://api.flutter.dev/flutter/widgets/SingleChildScrollView-class.html) |

登录页可以把纵向排列的表单放进滚动容器里。键盘弹出后，即使屏幕放不下整张表单，用户也能滚动到登录按钮。

#### 3.2 用什么控件显示内容、接收输入和响应点击？

以登录表单为例，标题用来阅读，输入框用来编辑，按钮用来触发操作。

| 登录页上的用途 | iOS · UIKit | Android · Views | Flutter |
| :--- | :--- | :--- | :--- |
| 显示山景、品牌图标 | [UIImageView](https://developer.apple.com/documentation/uikit/uiimageview) | [ImageView](https://developer.android.com/reference/android/widget/ImageView) | [Image](https://api.flutter.dev/flutter/widgets/Image-class.html) |
| 显示标题、字段名和错误提示 | [UILabel](https://developer.apple.com/documentation/uikit/uilabel) | [TextView](https://developer.android.com/reference/android/widget/TextView) | [Text](https://api.flutter.dev/flutter/widgets/Text-class.html) |
| 输入账号和密码 | [UITextField](https://developer.apple.com/documentation/uikit/uitextfield) | [EditText](https://developer.android.com/reference/android/widget/EditText) | [TextField](https://api.flutter.dev/flutter/material/TextField-class.html) |
| 点击「登录」提交表单 | [UIButton](https://developer.apple.com/documentation/uikit/uibutton) | [Button](https://developer.android.com/reference/android/widget/Button) | [FilledButton](https://api.flutter.dev/flutter/material/FilledButton-class.html) |

同样是图片，山景只用来装饰页面，用图片控件就够了。密码框里的眼睛图标还要响应点击，适合用带图标的按钮。

#### 3.3 App 里还有哪些常用的 UI 控件？

登录「山野笔记」后，用户可能想查找一篇笔记、上传照片，或者修改个人设置。下表按使用场景列出常用控件，点击名称可以查看各平台的具体用法。

| 控件与使用场景 | iOS · UIKit | Android · Views | Flutter |
| :--- | :--- | :--- | :--- |
| 开关 · 开启登录提醒 | [UISwitch](https://developer.apple.com/documentation/uikit/uiswitch) | [SwitchCompat](https://developer.android.com/reference/androidx/appcompat/widget/SwitchCompat) | [Switch](https://api.flutter.dev/flutter/material/Switch-class.html) |
| 滑块 · 调整照片亮度 | [UISlider](https://developer.apple.com/documentation/uikit/uislider) | [SeekBar](https://developer.android.com/reference/android/widget/SeekBar) | [Slider](https://api.flutter.dev/flutter/material/Slider-class.html) |
| 日期选择器 · 填写生日 | [UIDatePicker](https://developer.apple.com/documentation/uikit/uidatepicker) | [DatePicker](https://developer.android.com/reference/android/widget/DatePicker) | [CalendarDatePicker](https://api.flutter.dev/flutter/material/CalendarDatePicker-class.html) |
| 搜索框 · 按关键词查找笔记 | [UISearchBar](https://developer.apple.com/documentation/uikit/uisearchbar) | [SearchView](https://developer.android.com/reference/android/widget/SearchView) | [SearchBar](https://api.flutter.dev/flutter/material/SearchBar-class.html) |
| 列表 · 浏览笔记 | [UITableView](https://developer.apple.com/documentation/uikit/uitableview) | [RecyclerView](https://developer.android.com/reference/androidx/recyclerview/widget/RecyclerView) | [ListView](https://api.flutter.dev/flutter/widgets/ListView-class.html) |
| 下拉刷新 · 更新笔记列表 | [UIRefreshControl](https://developer.apple.com/documentation/uikit/uirefreshcontrol) | [SwipeRefreshLayout](https://developer.android.com/reference/androidx/swiperefreshlayout/widget/SwipeRefreshLayout) | [RefreshIndicator](https://api.flutter.dev/flutter/material/RefreshIndicator-class.html) |
| 进度条 · 显示照片上传进度 | [UIProgressView](https://developer.apple.com/documentation/uikit/uiprogressview) | [ProgressBar](https://developer.android.com/reference/android/widget/ProgressBar) | [LinearProgressIndicator](https://api.flutter.dev/flutter/material/LinearProgressIndicator-class.html) |
| 对话框 · 确认是否删除笔记 | [UIAlertController](https://developer.apple.com/documentation/uikit/uialertcontroller) | [AlertDialog](https://developer.android.com/reference/android/app/AlertDialog) | [AlertDialog](https://api.flutter.dev/flutter/material/AlertDialog-class.html) |
| 底部导航栏 · 切换笔记和个人中心 | [UITabBar](https://developer.apple.com/documentation/uikit/uitabbar) | [BottomNavigationView](https://developer.android.com/reference/com/google/android/material/bottomnavigation/BottomNavigationView) | [NavigationBar](https://api.flutter.dev/flutter/material/NavigationBar-class.html) |

比如，调节照片亮度和查看上传进度时，屏幕上都可能出现一条横线。亮度由用户拖动调节，适合用滑块。上传进度由应用更新，适合用进度条。选控件时，先问一句「用户要改变这个值，还是查看这个值？」

#### 3.4 如何通过配置控件属性还原设计稿？

选好控件后，就可以对照设计稿调整它的外观。以登录页为例，先看哪些属性需要配置，再看它们如何体现不同操作的主次。

| 属性类别 | 常见属性 | 登录页示例 |
| :--- | :--- | :--- |
| 颜色 | 背景色、文字颜色 | 登录按钮用深蓝色背景和白色文字 |
| 字体 | 字体、字号、字重 | 页面标题用较大的字号和粗体 |
| 形状与边框 | 圆角半径、边框宽度和颜色 | 输入框和登录按钮都用圆角，输入框加一圈细边框 |
| 图像资源 | 图片、图标、缩放方式 | 密码框里的显隐按钮用眼睛图标 |
| 状态样式 | 按下、禁用时的外观 | 登录按钮按下时背景加深，禁用时颜色变淡 |

「登录」和「注册」都是按钮。试着把它们都设成蓝底白字，两个操作就会同样醒目。设计稿只给「登录」填充蓝色背景，让「注册」以蓝色文字显示。这样，用户一眼就能看出哪个是当前页面的主要操作。

控件的外观确定了，接下来就要处理用户的操作。比如，用户既可以点「登录」，也可以按键盘上的「完成」。这两个入口怎样提交同一份表单？

### 4. View 如何处理用户交互？

同样是点击，点眼睛图标会切换密码显隐，点「登录」会提交表单。写 View 时，要把控件发出的事件和页面要执行的操作对应起来。

#### 4.1 用户操作如何转化为事件？

用户按下按钮再松开手指，按钮识别出一次点击，通知页面。这样的通知叫作**事件**。

| 用户操作 | 控件发出的事件 | View 的响应 |
| :--- | :--- | :--- |
| 在账号框里输入文字 | 文本发生变化 | 更新账号草稿 |
| 点击眼睛图标 | 显隐按钮被点击 | 切换密码的显示方式 |
| 点击「忘记密码？」 | 找回密码按钮被点击 | 打开找回密码页 |

页面可以把一个函数交给控件，等事件发生时由控件调用。这个函数叫作**事件回调**。例如，把 `切换密码显隐` 设为眼睛按钮的点击回调。

```text
密码可见 = 否

切换密码显隐()：
    密码可见 = 非 密码可见
    密码框.遮挡文字 = 非 密码可见
    显隐按钮.图标 = 密码可见 ? 带斜线的眼睛 : 眼睛

显隐按钮.点击时 = 切换密码显隐
```

每次点击只改变密码的显示方式和按钮图标，用户输入的密码保持不变。

#### 4.2 如何管理输入、焦点和键盘？

用户把光标移到账号中间，改变的是文字插入的位置。按下「下一项」，改变的是接收输入的控件。写表单时，要分别处理好这些细节。

| 管理内容 | View 在登录页上要做什么 |
| :--- | :--- |
| 文本输入 | 读取输入框的当前值，兼顾手动输入、粘贴和自动填充 |
| 编辑状态 | 保留光标位置、选区和输入法尚未确认的内容 |
| 焦点管理 | 让当前要填写的输入框接收键盘输入 |
| 键盘操作 | 按「下一项」移到密码框，按「完成」提交表单 |
| 自动填充 | 标明账号和密码字段的用途，方便系统一起填入 |

#### 4.3 不同事件如何共用一个处理函数？

点击「登录」和在密码框按「完成」都要提交表单。让两个控件共用一个回调，提交时再读取账号和密码。

```text
提交当前表单()：
    账号 = 账号框.当前文本
    密码 = 密码框.当前文本
    onSubmit(账号, 密码)

登录按钮.点击时 = 提交当前表单
密码框.按完成时 = 提交当前表单
```

这样，即使第一次用键盘提交失败，改完密码再点「登录」，`onSubmit` 收到的也是新密码。

提交后，按钮要显示「登录中…」，输入框也要暂停编辑。怎样让这些控件一起更新？

### 5. View 如何根据状态更新界面？

点击「登录」是一次**事件**，「正在登录」是一个可能持续几秒的**状态**。在这几秒里，View 要让用户知道提交已经生效，并防止重复提交。

#### 5.1 什么是状态渲染？

**状态渲染**就是根据当前状态决定界面显示什么、用户能做什么。看下表的「提交中」一行，同一个登录状态会同时影响三个地方。

| 登录状态 | 输入框 | 主按钮 | 提示区域 |
| :--- | :--- | :--- | :--- |
| 等待输入 | 可以编辑 | 登录，可点击 | 留空 |
| 提交中 | 保留内容，暂停编辑 | 登录中，禁用 | 隐藏旧错误 |
| 凭据被拒绝 | 可以继续修改 | 登录，可重试 | 账号或密码错误 |
| 服务不可用 | 保留已填内容 | 登录，可重试 | 服务暂不可用，请稍后重试 |
| 登录成功 | 结束本次填写 | 随表单退出 | 显示登录后的内容 |

以输入框和登录按钮为例，三个控件属性都可以从 `正在提交` 这个值算出来。

```text
正在提交 = 登录状态.阶段 == 提交中
输入框.可编辑 = 非 正在提交
按钮.可点击 = 非 正在提交
按钮.文字 = 正在提交 ? "登录中…" : "登录"
```

登录失败后，`正在提交` 变为假，输入框就能继续编辑，按钮也恢复为可点击的「登录」。

#### 5.2 什么是数据绑定？

把数据和控件属性关联起来，让变化自动同步，叫作**数据绑定**。以账号框为例，两种绑定方式的区别在于用户输入后，账号数据怎样更新。

| 绑定方式 | 账号数据变化时 | 用户修改输入时 |
| :--- | :--- | :--- |
| 单向数据绑定 | 输入框显示新账号 | 页面通过输入事件更新账号数据 |
| 双向数据绑定 | 输入框显示新账号 | 绑定机制自动把新值写回账号数据 |

> **参考文档**
>
> - [iOS · SwiftUI 的 `@Binding`](https://developer.apple.com/documentation/swiftui/binding)
> - Android · [单向数据流](https://developer.android.com/develop/ui/compose/architecture)和[双向数据绑定](https://developer.android.com/topic/libraries/data-binding/two-way)
> - [Flutter · Riverpod 的 `ref.watch`](https://riverpod.dev/docs/concepts2/refs)

#### 5.3 如何通过反馈和动画呈现状态变化？

在开头的演示里，用预填的 `demo` 和 `wrong` 点一次「登录」。看到错误提示后，把密码改成 `mvvm` 再试，留意按钮和提示的变化。

- **即时反馈**。提交后，按钮立即显示「登录中…」并禁用，同时清除上一次的错误提示。
- **结果反馈**。登录失败后，保留输入，显示「账号或密码错误」，让用户可以直接修改密码再试。
- **过渡动画**。示例里提示出现时，按钮直接下移。App 也可以让提示区域逐渐展开，带动按钮平滑下移，例如使用 Flutter 的 [AnimatedSize](https://api.flutter.dev/flutter/widgets/AnimatedSize-class.html)。

从提交到重试，View 要更新按钮和提示，也要保留用户的输入。页面多次刷新时，怎样才能保住这份输入？

### 6. 什么是 View 的生命周期？

在登录页填好账号，点「忘记密码？」，再点「取消」。登录页又出现了，这时候要重新创建输入框吗？

**View 从创建到销毁的整个过程，叫作它的生命周期。** 如果原来的登录页还在，返回时就可以继续使用原来的输入框。

#### 6.1 View 会经历哪些阶段？

假设打开找回密码页时，App 会保留登录页。沿着图里的两条返回路径，看看「更新界面」和「再次显示」有什么区别。

```mermaid
flowchart TB
    A[创建] -->|首次显示| B[页面可见]
    B -->|提交或登录失败| C[更新界面]
    C --> B
    B -->|打开找回密码页| D[暂时不可见]
    D -->|取消后再次显示| B
    B -->|登录成功并移除页面| E[销毁]
```

点击「登录」后，按钮变成「登录中…」，页面一直可见，这就是一次**更新**。从找回密码页返回时，原本被遮住的登录页重新出现在屏幕上，这就是**再次显示**。

同一个 View 只创建一次，期间可以多次更新、隐藏和显示。销毁后，它的生命周期就结束了。下次打开登录页，App 会创建新的 View。

#### 6.2 每个阶段适合做什么？

安排代码时，先判断这项工作需要做一次，还是每次页面显示或数据变化时都要做。

| 阶段 | 适合做什么 | 登录页示例 |
| :--- | :--- | :--- |
| 创建 | 初始化页面需要的对象，建立监听 | 创建输入控制器，监听登录状态 |
| 首次显示 | 在界面就绪后安排初始交互 | 如果账号为空，让账号框获得焦点 |
| 更新 | 根据最新状态调整控件 | 提交时禁用按钮，失败后显示提示，保留已填内容 |
| 暂时不可见 | 保留编辑进度，暂停只在可见时需要的工作 | 打开找回密码页时保留输入，暂停页面动画 |
| 再次显示 | 处理返回结果，恢复必要的交互 | 取消找回时保留原来的输入，重置成功后让密码框获得焦点 |
| 销毁 | 取消手动注册的监听，释放自己创建的资源 | 停止监听登录状态，释放输入控制器 |

如果每次更新都新建一个空的输入控制器，按钮刚变成「登录中…」，用户填好的账号就可能消失。把控制器留到页面销毁时再释放，登录失败后用户就能接着修改。

> **参考文档**
>
> - [iOS · 视图的加载与显示](https://developer.apple.com/documentation/uikit/displaying-and-managing-views-with-a-view-controller)
> - [Android · Fragment 及其视图的生命周期](https://developer.android.com/guide/fragments/lifecycle)
> - [Flutter · State 生命周期](https://api.flutter.dev/flutter/widgets/State-class.html)

从找回密码页返回时，登录页又怎样知道用户是取消了操作，还是已经重置了密码？

### 7. View 如何处理页面导航？

点「忘记密码？」后，用户还要回到登录页。登录成功后，用户会进入首页。设计导航时，先想清楚**用户要去哪里，还需不需要回来**。

#### 7.1 从找回密码页返回时，怎样处理结果？

在开头的演示里，点「忘记密码？」，分别试试「取消」和「模拟重置成功」。两次都回到登录页，密码框的内容却不同。

| 找回密码页返回的结果 | 登录页的处理 |
| :--- | :--- |
| 取消 | 保留原来的账号和密码 |
| 重置成功，返回已验证的账号 | 回填账号，清空旧密码，把焦点移到密码框，提示用户输入新密码 |

找回密码页只需返回结果，登录页负责更新自己的控件。

> **参考文档**
>
> - [iOS · 通过 Unwind Segue 返回并传递数据](https://developer.apple.com/documentation/uikit/dismissing-a-view-controller-with-an-unwind-segue)
> - [Android · 在 Fragment 之间传递结果](https://developer.android.com/guide/fragments/communicate)
> - [Flutter · 从页面返回数据](https://docs.flutter.dev/cookbook/navigation/returning-data)

#### 7.2 登录成功后，怎样避免重复跳转？

如果每次刷新时只要看到「已登录」就执行一次跳转，可能会打开多个首页。可以让应用入口直接根据登录状态选择页面。未登录时显示登录页，登录后显示首页。再次刷新时，用户仍停留在同一个首页。

导航决定用户下一步去哪里。换成横屏或小窗口后，用户还能看见并点到这些入口吗？

### 8. View 如何适应不同的运行环境？

在登录页输入密码时，把手机转成横屏，键盘上方可能只够显示一个输入框。即使登录状态没有变化，View 也需要根据当前的运行环境调整界面。

| 环境变化 | View 需要考虑什么 |
| :--- | :--- |
| 屏幕尺寸与方向 | 根据可用空间调整表单宽度和控件的排列方式 |
| 系统栏与安全区域 | 避免标题和操作按钮被系统栏遮挡 |
| 软键盘 | 让正在编辑的输入框保持可见，必要时允许用户滚动到登录按钮 |
| 浅色与深色主题 | 切换背景、文字和图标的颜色，选用适合当前主题的图片 |
| 语言与地区 | 调整文案、阅读方向以及日期和数字的显示格式 |

登录页、注册页和找回密码页都要适应这些变化。哪些规则可以统一管理，哪些功能可以封装成三个页面共用的组件？

## 第二部分 用设计系统统一多个页面的体验

### 9. 为什么需要设计系统？

登录页、注册页和找回密码页各有一个主按钮。设计师想把所有主按钮的圆角从 12 调到 20，输入框保持不变。如果每个页面都单独写了一套样式，这次就要改三处。等 App 有了几十个页面，怎么保证一个都没漏？

**设计系统（Design System）是一套团队共同使用的设计规范、组件和使用指南。** 比如，团队可以统一主按钮的样式，约定提交时显示进度、暂停响应点击，再把这些约定做成一个可复用的按钮组件。

三个页面共用这个组件，调整圆角就只需改一处。以后再做「修改密码」页，设计师和开发者可以直接复用主按钮，测试人员也能按同一套规则验收。用户无论在哪个页面提交表单，都能看到一致的反馈。

接下来先介绍设计系统的六个方面，再把这些约定整理成一份可以查阅的 App 设计系统规范。

- **统一视觉规范与主题管理**　按用途管理颜色、文字样式和尺寸，切换主题时一起更新按钮的背景色和文字色。
- **统一文案管理与国际化**　按范围存放通用文案和业务文案，按用途命名，按语言和地区选择译文、处理复数和日期格式。
- **统一图标与多媒体资源管理**　区分通用资源和业务资源，按范围、类型和用途命名，用同一标识管理不同主题和分辨率的资源版本。
- **构建可复用的 UI 组件**　把布局适配、交互反馈和动效封装到表单、按钮、输入框等组件中，页面提供内容、状态和操作回调。
- **统一页面导航与转场规范**　根据任务选择页面打开方式，统一导航栏布局、转场动画和返回交互。
- **组件和页面需要考虑的边界情况**　明确内容过长、空间不足、重复提交、网络异常和页面退出时，组件和页面应该怎样响应。
- **山野笔记 App 设计系统规范**　列出颜色、字体、间距、圆角等常用样式的取值和用途，约定资源命名与公共组件的使用规则。

接下来，我们按这个顺序逐一展开，先从主按钮的颜色说起。

### 10. 统一视觉规范与主题管理

设计师希望所有主按钮在浅色主题下用深蓝色，在深色主题下用浅蓝色。如果每个页面都自己选颜色，改版时很容易漏掉某个按钮。

可以把反复使用的颜色、字号、间距等设计值按用途命名，形成[设计令牌（Design Token）](https://www.designtokens.org/tr/2025.10/format/)。**主题为这些名字提供具体的值，控件按用途取用。**

- **颜色**　把按钮背景和按钮文字作为一组配色，切换主题时一起更新。
- **文字**　把字体、字号、字重和行高组合成标题、正文、按钮文字等样式。
- **尺寸**　统一常用的间距、图标尺寸和圆角。即使按钮和输入框现在的圆角相同，只要以后可能分开调整，就分别命名。

> **参考文档**
>
> - [iOS · 支持深色模式](https://developer.apple.com/documentation/uikit/supporting-dark-mode-in-your-interface)
> - [Android · Compose 中的 Material 3 主题](https://developer.android.com/develop/ui/compose/designsystems/material3)
> - [Flutter · 使用主题共享颜色和文字样式](https://docs.flutter.dev/cookbook/design/themes)

主题决定按钮长什么样。按钮上显示「登录」还是「Sign in」，还要看页面选用了哪条文案，以及用户使用哪种语言。

### 11. 统一文案管理与国际化

登录页标题和提交按钮都写着「登录」。如果两处共用同一条文案，把标题改成「欢迎回来」时，按钮也会跟着变。**两处文案是否共用，取决于它们的含义和修改时机。**

- **按范围存放**　「取消」「重试」放在通用文案中，网络异常等通用提示集中管理。「账号或密码错误」由账号模块维护。
- **按用途命名**　用模块或页面名加上文案用途，区分标题、按钮和提示。同一条文案在不同语言中使用相同的标识。
- **按语言和地区显示**　View 提供文案标识和参数，本地化工具选择译文、处理复数和日期等格式。翻译倒计时这类带参数的文案时，保留完整句子，方便调整语序。

> **参考文档**
>
> - [iOS · 使用字符串目录管理翻译和复数形式](https://developer.apple.com/documentation/Xcode/localizing-and-varying-text-with-a-string-catalog)
> - [Android · 应用本地化与语言资源](https://developer.android.com/guide/topics/resources/localization)
> - [Flutter · 国际化指南](https://docs.flutter.dev/ui/internationalization)（消息资源、复数、日期与数字格式化）

切换语言时还要检查长译文能否完整显示，以及阅读方向变化后，输入框末尾的图标是否仍在合适的位置。

### 12. 统一图标与多媒体资源管理

换掉登录页顶部的山景图，注册页可以保持原样。换掉密码框里的眼睛图标，所有使用密码框的页面都应该一起更新。资源放在哪里，取决于谁使用它、谁负责维护它。

- **区分通用和业务资源**　搜索、返回和密码显隐图标可以跨模块共用。登录页背景、注册引导插图留在账号模块。
- **统一命名**　按使用范围、资源类型和用途命名，方便查找图标、图片、动画、音频和视频。用「登录页顶部背景」描述用途，将来换掉山景也不用改名。
- **管理不同版本**　同一张图的深浅色版本、不同分辨率版本共用一个资源标识，由资源加载工具根据当前环境选择。

> **参考文档**
>
> - [iOS · 使用资源目录管理素材](https://developer.apple.com/documentation/xcode/managing-assets-with-asset-catalogs)
> - [Android · 组织应用资源与备选资源](https://developer.android.com/guide/topics/resources/providing-resources)
> - [Flutter · 添加资源和图片](https://docs.flutter.dev/ui/assets/assets-and-images)

有了显示和隐藏密码的图标，下一步就可以把图标切换和密码显隐一起封装进密码输入框。

### 13. 构建可复用的 UI 组件

登录页、注册页和修改密码页都要支持密码显隐。如果每个页面各写一遍，修复一次光标跳动的问题就得改三个地方。把这段交互封装在密码输入框里，三个页面就能共用同一份实现。

设计一个组件时，除了看它长什么样，还要考虑**空间变化时怎样布局，用户操作时怎样反馈，状态切换时怎样过渡**。页面提供内容、状态和操作回调。

| 组件 | 组件统一处理 | 页面决定 |
| :--- | :--- | :--- |
| 表单页模板 | 窄屏留出边距，宽屏限制表单宽度并居中，键盘弹出时滚动到当前字段 | 标题、字段顺序和主操作 |
| 主按钮 | 按下时改变底色，提交中保持尺寸、显示进度并暂停点击 | 何时允许提交，点击后执行什么操作 |
| 密码输入框、搜索框 | 为显隐或清空按钮留出空间，长文本随光标滚动 | 密码校验规则、搜索范围 |
| 行内提示 | 长文案自动换行，提示区展开或收起时带动下方控件移动 | 提示内容，何时显示或清除 |
| 弹窗、短提示 | 内容排版、出现和消失的动效、关闭方式 | 何时需要用户确认，如何处理选择 |
| 列表内容区 | 首次加载时显示骨架屏，刷新时保留已有内容，加载失败时提供重试入口 | 何时显示空状态，重试时加载哪些数据 |

例如，登录页和注册页可以共用一个表单页模板 `FormPage`。模板根据[可用空间](https://developer.android.com/develop/ui/compose/layouts/adaptive/support-different-screen-sizes)安排内容，统一处理[系统栏和键盘遮挡](https://developer.android.com/develop/ui/compose/system/insets)。注册页多了验证码和用户协议，只要按顺序传入这些内容，就能沿用相同的滚动规则。

组件也要给页面留出选择。比如，确认弹窗负责显示选项并返回用户的选择。注册页是否有未保存的输入、用户点返回时要不要弹窗，则由页面的导航规则决定。

### 14. 统一页面导航与转场规范

在登录页点「注册」，App 打开一个新页面。资料填到一半时点返回，App 在表单上方弹出「放弃注册？」。为什么一个操作要切换页面，另一个只需弹窗？

#### 14.1 页面怎样打开和退出？

页面出现和离开时的视觉变化叫作**转场**。填写资料需要完整的操作空间，确认是否放弃则要让用户看见即将丢失的内容。「山野笔记」按任务选择打开方式，同类页面沿用一致的转场效果。

| 打开方式 | 适用场景 | 示例 | 转场与退出 |
| :--- | :--- | :--- | :--- |
| 进入下一级页面 | 需要完整空间继续操作 | 从登录页进入注册页或找回密码页 | 沿用系统页面切换动画，返回时回到上一级 |
| 模态页面 | 临时完成一项独立任务 | 注册时查看用户协议全文 | 覆盖当前页面，关闭后回到原来的填写位置 |
| 底部面板 | 从少量选项中选择一项 | 选择验证码接收方式 | 从底部展开，选定或取消后收起 |
| 确认弹窗 | 需要用户确认一个影响较大的操作 | 确认是否放弃注册 | 在当前页面上方出现，关闭时保留下方页面 |

#### 14.2 导航栏和返回操作怎样保持一致？

- **导航栏**　起始侧放返回或关闭按钮，标题说明当前页面，末尾放可选操作。登录、注册这类表单的主按钮留在表单内。
- **返回操作**　导航栏返回、系统返回和滑动返回都遵守同一条规则。注册资料尚未保存时，无论从哪个入口离开，都先询问是否放弃。
- **关闭浮层**　优先关闭最上层的弹窗或面板。用户在「放弃注册？」弹窗上按返回，只关闭弹窗，注册页和已填内容都保留。

可以在注册页填一半资料，分别用不同方式返回。选择「继续填写」后，用户都应该能从刚才的位置接着输入。类似的边界情况也值得在其他组件和页面中逐一检查。

### 15. 组件和页面需要考虑的边界情况

登录页上的错误提示只有一行时，按钮正好放得下。如果提示变成三行，键盘又占了半个屏幕，用户还能看到错误原因、改好密码并重新提交吗？

#### 15.1 组件要考虑哪些边界情况？

单独预览组件时，可以试试内容为空、文字特别长，或者用户在操作过程中改变了组件状态。

| 组件 | 边界情况 | 组件应该怎样响应 |
| :--- | :--- | :--- |
| 输入框 | 粘贴的账号超过输入框宽度 | 文字随光标横向滚动，末尾的清空按钮留在原位 |
| 密码框 | 在密码中间移动光标后切换显隐 | 保留输入内容和光标位置，用户能接着编辑 |
| 行内提示 | 错误说明从一行变成三行，随后被清除 | 文字完整换行，清除后收起提示区域，不留空白 |
| 主按钮 | 按钮进入加载状态后，用户又点了一次 | 保持按钮尺寸，显示进度，忽略这次点击 |
| 确认弹窗 | 翻译后的两个按钮标题并排放不下 | 改为上下排列，完整显示两个选项 |
| 搜索框 | 用户清空最后一个字符 | 隐藏清空按钮，保留焦点，通知页面搜索词已为空 |

#### 15.2 页面要考虑哪些边界情况？

即使登录按钮已经禁用，用户仍可能按键盘上的「完成」。两个入口都能提交表单，页面需要在共用的提交操作里检查是否正在登录。

| 场景 | 边界情况 | 页面应该怎样响应 |
| :--- | :--- | :--- |
| 空间不足 | 横屏时键盘弹出，错误提示又占了三行 | 让当前输入框保持可见，允许滚动查看完整提示和登录按钮 |
| 重复提交 | 点「登录」后立刻按键盘上的「完成」 | 在本次提交结束前只发起一次请求 |
| 网络异常 | 登录请求超时 | 结束等待，保留输入，提示用户重试 |
| 数据为空 | 设备列表加载成功，但没有记录 | 显示空状态，说明当前没有设备 |
| 刷新失败 | 列表已有数据，刷新时断网 | 保留原列表，提示刷新失败并提供重试入口 |
| 结果顺序颠倒 | 先后搜索两个设备名，第一次的结果最后才返回 | 只显示与当前搜索词对应的最新结果 |
| 页面已销毁 | 离开登录页后，请求才返回错误 | 忽略这次对旧页面的更新，避免在新页面弹出登录错误 |

回到开头的例子，**提示组件负责把三行文字显示完整，表单页负责让用户滚动到登录按钮**。把这些职责写进设计系统，登录页和注册页就能沿用同一套处理规则。

### 16. 山野笔记 App 设计系统规范

新增「修改密码」页时，标题用多大的字？两个密码框之间留多少空间？保存按钮用什么颜色？下面这份示例规范按用途列出可直接选用的样式。尺寸以逻辑单位表示，具体数值是这个示例项目的约定。

#### 16.1 颜色

颜色按用途命名。每个用途分别指定浅色和深色主题下的取值。带底色的控件要同时指定背景色和内容色。

| 颜色名称 | 浅色主题 | 深色主题 | 使用位置 |
| :--- | :--- | :--- | :--- |
| 品牌主色 | `#1D4ED8` | `#93C5FD` | 主按钮背景、文字按钮、选中项 |
| 品牌辅助色 | `#244474` | `#BFDBFE` | 品牌名称、辅助图形 |
| 主按钮内容色 | `#FFFFFF` | `#102A43` | 主按钮内的文字、图标和进度指示器 |
| 主按钮按下色 | `#1E40AF` | `#60A5FA` | 手指按住主按钮时的背景 |
| 页面背景色 | `#FFFFFF` | `#101828` | 页面底色 |
| 容器背景色 | `#F8FAFC` | `#1D2939` | 卡片、弹窗、底部面板 |
| 弱强调背景色 | `#EFF5FC` | `#26364A` | 提示区、分组底色 |
| 主要文字色 | `#142744` | `#F2F4F7` | 标题、正文、输入内容 |
| 次要文字色 | `#52647E` | `#B6C2D4` | 辅助说明、时间、次要图标 |
| 禁用色 | `#99ABC4` | `#66758A` | 暂不可用的文字和图标 |
| 边框色 | `#99ABC4` | `#52647E` | 输入框轮廓、卡片边框 |
| 分割线色 | `#DBE5F2` | `#344054` | 相邻列表项之间的细线 |
| 成功色 | `#146349` | `#6CE9A6` | 密码重置成功、保存完成 |
| 警告色 | `#92400E` | `#FEC84B` | 验证码即将过期、离开后会丢失草稿 |
| 错误色 | `#B42318` | `#FDA29B` | 字段校验失败、登录失败、危险操作 |

例如，「登录」按钮用品牌主色做背景，文字用主按钮内容色。「忘记密码？」直接用品牌主色显示文字，背景保持透明。

#### 16.2 字体与文字样式

默认使用系统字体。每种文字样式同时规定字号、行高和字重。输入内容与按钮文字虽然都是 16 号，按钮文字稍粗，便于区分操作和内容。

| 样式 | 字号 / 行高 | 字重 | 使用位置 |
| :--- | :--- | :--- | :--- |
| 大标题 | 32 / 40 | 粗体 | 欢迎页、引导页主标题 |
| 页面标题 | 24 / 32 | 粗体 | 登录、注册、修改密码 |
| 分区标题 | 20 / 28 | 半粗 | 账号安全、登录设备等内容分区 |
| 卡片标题 | 18 / 26 | 半粗 | 设备名称、弹窗标题 |
| 正文 | 16 / 24 | 常规 | 输入内容、列表内容、较长的说明 |
| 字段标签 | 16 / 24 | 中等 | 账号、密码、确认密码 |
| 按钮文字 | 16 / 24 | 中等 | 登录、保存、重新发送 |
| 辅助文字 | 14 / 20 | 常规 | 字段提示、错误原因、更新时间 |
| 小字说明 | 12 / 16 | 常规 | 状态标签、图片注释 |

倒计时和持续变化的读数使用等宽数字，避免数字变化时旁边的文字来回移动。

#### 16.3 间距

同一组内容靠近放置，不同组之间留出更大的距离。常用间距按 4 的倍数递增，细小的局部调整可以用 2。

| 间距 | 使用位置 |
| ---: | :--- |
| 2 | 小标签内部的上下留白 |
| 4 | 图标与角标、相邻的两行辅助说明 |
| 8 | 标签与输入框、图标与文字 |
| 12 | 输入框左右内边距、紧凑列表项的上下留白 |
| 16 | 账号与密码两组字段之间、卡片内边距 |
| 20 | 弹窗内容与边缘之间 |
| 24 | 页面左右边距、标题与表单之间 |
| 32 | 两个独立内容分区之间 |

页面边距和标题下方的间距虽然都是 24，仍要分别命名。平板上调整页面边距时，标题和表单之间的距离可以保持不变。

#### 16.4 圆角、尺寸与边框

圆角跟随控件类型。主按钮与输入框分别管理，方便以后单独调整。

| 圆角 | 使用位置 |
| ---: | :--- |
| 0 | 贴合屏幕边缘的全宽图片、整页背景 |
| 8 | 小型标签、紧凑按钮 |
| 12 | 输入框、搜索框、主按钮 |
| 16 | 设备卡片、内容卡片 |
| 20 | 确认弹窗、底部面板的上边缘 |
| 高度的一半 | 胶囊标签、圆形头像 |

控件尺寸要说明哪些值固定，哪些值允许随内容增长。

| 项目 | 取值 | 使用规则 |
| :--- | :--- | :--- |
| 图标 | 16 / 24 / 32 | 分别用于行内提示、工具栏操作和功能入口 |
| 图标按钮 | 48 × 48 | 密码框末尾为显隐按钮保留的空间，内部图标为 24 × 24 |
| 输入框、主按钮 | 最小高度 48 | 文字和上下内边距需要更多空间时，控件随内容增高 |
| 表单 | 最大宽度 440 | 窄屏保留页面边距，宽屏居中 |
| 输入框边框 | 默认 1，聚焦 2 | 聚焦时使用品牌主色，边框向内绘制，控件位置保持不变 |
| 分割线 | 1 | 用于列表项和弹窗操作区之间的分隔 |

#### 16.5 文案、图标与多媒体资源

文案按 `表名.条目名` 标识，媒体文件按 `范围_类型_用途` 命名。条目名和文件名使用小写字母，单词之间用下划线分隔。下表省略了文件扩展名。

| 类别 | 标识示例 | 使用规则 |
| :--- | :--- | :--- |
| 通用文案 | `common.retry` | 多个业务共用的重试、取消等操作 |
| 通用错误 | `errors.service_unavailable` | 不同页面均可使用的服务异常提示 |
| 业务文案 | `auth.login_title`、`auth.login_submit` | 登录标题和提交按钮分别维护 |
| 通用图标 | `common_icon_show_password`、`common_icon_hide_password` | 按点击后执行的操作命名 |
| 通用动画 | `common_animation_loading` | 跨页面复用的加载动画 |
| 通用音频 | `common_audio_notification` | 通知提示音 |
| 业务图片 | `auth_image_login_header` | 登录页顶部的山景图 |
| 业务视频 | `auth_video_account_setup` | 账号设置教学视频 |

同一条文案在不同语言中使用相同的标识和参数。带数量的提示保留完整句子，按目标语言处理单复数，可参考 [ICU MessageFormat](https://unicode-org.github.io/icu/userguide/format_parse/messages/)。同一图标的深浅色版本和不同分辨率版本也共用一个标识。

#### 16.6 公共组件

组件规范同时列出默认样式和状态变化时的行为，方便设计、开发和测试按同一份约定检查。

| 组件 | 默认样式或用途 | 状态与行为 |
| :--- | :--- | :--- |
| 主按钮 | 品牌主色背景，使用按钮文字样式 | 按下时切换到主按钮按下色，禁用时降低不透明度，提交中保持尺寸、显示进度并暂停点击 |
| 密码输入框 | 默认遮挡文字，末尾显示显隐按钮 | 切换显隐时保留输入和光标位置，出错时在下方显示提示 |
| 搜索框 | 末尾预留清空按钮的位置 | 有内容时显示清空按钮，清空后保留输入焦点 |
| 确认弹窗 | 使用卡片标题和正文样式 | 取消或关闭时保留原内容，明确确认后才执行操作 |
| 加载提示与骨架屏 | 局部等待用进度指示器，首次加载已知布局时用骨架屏 | 刷新时保留已有内容 |
| 空状态与错误页 | 插图、说明和可选操作 | 请求成功但没有数据时显示空状态，加载失败时提供重试入口 |

回到「修改密码」页。标题选用 24 号页面标题，两个密码字段之间留 16，底部复用主按钮，把文字换成「保存」。这几项都有了依据，接下来就可以把主题、资源和组件放进工程里。

## 第三部分 在工程中组装和测试登录页

### 17. 怎样组织页面、ViewModel 和公共组件？

假设注册页要加一个「确认密码」输入框。页面要多显示一个字段，ViewModel 要检查两次输入是否一致，界面状态里还要能表示「两次密码不一致」。这三处代码经常一起改，适合放在同一个功能目录 `Register/` 里。

#### 17.1 先按业务分模块，再按功能建目录

「山野笔记」把登录、注册和找回密码归到账号模块 `Features/Auth/`。每个任务各有一份表单，各自管理提交进度和错误提示。先看 `Login/` 下的文件，再看哪些内容放在账号模块和设计系统里。

```text
├── App/
│   └── Routing/                  注册页面入口，处理跨模块跳转和访问条件
├── Features/
│   └── Auth/
│       ├── Login/
│       │   ├── LoginView         连接 ViewModel，处理页面交互
│       │   ├── LoginViewModel    处理登录操作，更新登录状态
│       │   ├── LoginUiState      定义登录阶段
│       │   └── Components/
│       │       └── LoginForm     组合控件，管理输入和焦点
│       ├── Register/
│       │   ├── RegisterView
│       │   ├── RegisterViewModel
│       │   └── RegisterUiState
│       ├── RecoverPassword/
│       │   ├── RecoverPasswordView
│       │   ├── RecoverPasswordViewModel
│       │   └── RecoverPasswordUiState
│       ├── Data/                 登录、注册等功能共用的账号仓储
│       ├── Components/           注册和找回密码共用的验证码发送区
│       └── Resources/
│           ├── Strings/          账号模块文案（auth）
│           ├── Images/           登录页背景和注册引导插图
│           └── Videos/           账号设置教学视频
├── DesignSystem/
│   ├── Tokens/                   色值、字号、间距、形状、动效
│   ├── Theme/                    主按钮、正文等用途对应的样式
│   ├── Components/               主按钮、输入框、确认弹窗、状态提示
│   ├── Layouts/                  表单页、列表页等页面模板
│   └── Resources/
│       ├── Strings/              通用操作（common）与通用错误（errors）
│       ├── Icons/                通用图标
│       ├── Animations/           通用动画
│       └── Audio/                通用音频
└── Navigation/                   入栈、返回、传回结果与转场
```

这里只展开与页面相关的目录。以找回密码为例，`Features/Auth/` 定义页面需要接收的账号和返回的重置结果，`App/Routing/` 注册入口，`Navigation/` 负责打开页面和传回结果。

这里的 `LoginView` 和 `LoginForm` 都属于 View。把表单单独提出来，便于给它传入不同状态，独立检查布局和交互。简单页面可以先把表单写在页面里，只有几行的状态定义也可以和 ViewModel 放在同一个文件里。

目录按用户要完成的任务划分。如果以后把找回密码分成「验证身份」和「设置新密码」两步，两个页面仍然可以放在 `RecoverPassword/` 下。

#### 17.2 一个组件应该留在页面里，还是放到公共目录？

先看哪些页面会用到它，再看它需要知道哪些业务规则。以登录表单、验证码发送区和主按钮为例，它们的复用范围逐步扩大。

| 组件 | 它需要知道什么 | 放在哪里 |
| :--- | :--- | :--- |
| 登录表单 | 哪两个字段一起提交，登录失败时提示显示在哪里 | `Features/Auth/Login/Components/` |
| 验证码发送区 | 何时允许重发，怎样显示倒计时，注册和找回密码都要用 | `Features/Auth/Components/` |
| 主按钮 | 显示什么文字、是否正在等待、点击时调用哪个回调 | `DesignSystem/Components/` |

可以用注册页来检查这次拆分。把主按钮的文字换成「注册」，传入注册进度和注册回调，按钮就应该能用。如果还得创建一个 `LoginViewModel`，说明按钮里藏着登录逻辑。

登录和注册可以共用账号仓储，提交进度则分别由两个 ViewModel 管理。接下来看看登录页怎样把这些状态交给表单。

### 18. 怎样把登录表单接到 ViewModel 上？

回到「山野笔记」。第一次用键盘提交，密码错了。改完密码再点「登录」，这次要用新密码发起请求。要走通这条路径，先分清两件事。**用户正在编辑什么，由表单管理。本次登录进展到哪一步，由 ViewModel 管理。**

#### 18.1 LoginView 怎样传递操作和状态？

从 `LoginForm` 出发，沿着箭头走一圈。用户提交时，账号和密码传给 ViewModel。请求有了结果，沿另一个方向传回表单的是新的登录状态。

```mermaid
flowchart LR
    F[LoginForm] -->|提交账号和密码| P[LoginView]
    P -->|submit| V[LoginViewModel]
    V -->|发布 LoginUiState| P
    P -->|更新控件| F
```

`LoginView` 创建表单时，把 ViewModel 的登录方法交给表单作为提交回调。之后每次收到新的 `LoginUiState`，页面只需更新已有表单。下面的伪代码中，`observe` 会先给出当前状态，随后通知每次变化。

```text
LoginView(vm, 账号导航)：
    创建时：
        表单 = LoginForm()
        表单.提交时 = vm.submit
        表单.点击注册时 = 账号导航.打开注册页
        表单.点击忘记密码时 = 找回密码
        取消观察 = vm.observe(表单.更新)

    找回密码()：
        结果 = 等待 账号导航.打开找回密码页(表单.当前账号)
        如果页面已销毁或结果为取消：返回
        如果结果为重置成功：
            vm.clearError()
            表单.回填账号并清空密码(结果.已验证账号)
            表单.聚焦密码框()
            显示短提示(文案(auth.password_reset))

    销毁时：
        取消观察()
        释放表单占用的资源
```

`账号导航` 由账号模块提供，封装「打开注册页」和「打开找回密码页」这两个操作。通用的 `Navigation/` 只负责执行跳转和传回结果。

这里的 `vm` 是一个 `LoginViewModel` 实例。它收到提交后，先把状态改成「提交中」，再调用账号仓储。请求尚未结束时，它会忽略后续提交。这样，即使第二次点击发生在按钮变灰之前，也只会发起一次请求。

登录成功后，应用入口根据登录状态切换到首页。找回密码成功则要回到原表单，所以页面先清除旧的登录错误，再让用户输入新密码。

#### 18.2 表单怎样保留输入、更新控件？

用 `FormPage` 做页面模板，标题取自 `auth.login_title`，背景使用 `auth_image_login_header`。按设计稿依次放入账号框、密码框、「忘记密码？」、行内提示、主按钮和注册入口。

表单创建时绑定事件，之后每次更新都保存最新的 `正在提交`，供两个提交入口共同检查。主按钮进入加载状态时会按第 16.6 节的约定暂停响应点击。

```text
LoginForm：
    正在提交 = 否

    创建时：
        账号框.按下一项时 = 聚焦密码框
        密码框.按完成时 = 提交当前表单
        主按钮.点击时 = 提交当前表单
        忘记密码按钮.点击时 = () → 点击忘记密码时()
        注册按钮.点击时 = () → 点击注册时()

    提交当前表单()：
        如果正在提交或必填项检查未通过：返回
        提交时(账号框.当前文本, 密码框.当前文本)

    更新(登录状态)：
        如果登录状态为 Success：隐藏表单并返回
        正在提交 = (登录状态 == Submitting)
        两个输入框.可编辑 = 非 正在提交
        忘记密码按钮和注册按钮.可用 = 非 正在提交
        主按钮.状态 = 正在提交 ? 加载中 : 可用
        主按钮.文字 = 正在提交 ? 文案(auth.logging_in) : 文案(auth.login_submit)
        行内提示.内容 = 根据登录状态选择：
            Rejected    → 文案(auth.invalid_credentials)
            Unavailable → 文案(errors.service_unavailable)
            其他        → 无
```

初次订阅收到 `Idle`，表单可以编辑。提交后进入 `Submitting`，两个输入框暂停编辑。`Rejected` 和 `Unavailable` 都恢复编辑，分别显示凭据错误和服务不可用的提示。收到 `Success` 时隐藏表单。

注意 `更新` 里没有给账号框和密码框赋值。第一次登录失败时，用户填过的内容还在。等用户改完密码，`提交当前表单` 才重新读取两个输入框。键盘和按钮因此都能拿到最新值。

#### 18.3 用示例账号走一遍失败和重试

打开[山野笔记登录演示](/demos/app-mvvm-view.html)，保留预填的账号 `demo` 和密码 `wrong`。在账号框按回车，焦点会移到密码框。再按一次回车提交，按下表检查界面。

| 操作或时刻 | 应该看到什么 | 如果不符合预期，先检查哪里 |
| :--- | :--- | :--- |
| 在密码框按回车 | 按钮显示「登录中…」，两个字段暂停编辑 | 键盘事件是否触发提交，表单是否收到提交中状态 |
| 出现「账号或密码错误」 | 账号仍是 `demo`，密码可以继续修改，登录按钮下移 | 更新时有没有重新创建表单，提示是否放在按钮上方 |
| 把密码改为 `mvvm`，点击「登录」 | 旧错误消失，随后显示「你好，小明」 | 提交时是否读取最新密码，应用入口是否收到成功状态 |

点「重新体验」，把账号改成 `offline` 再提交。这次同一位置会显示「服务暂不可用，请稍后重试」。只改一个输入值，就能检查两种失败状态是否选对了文案。

网页演示在本地模拟登录结果和子页面返回，方便观察界面。要确认快速连点时仓储究竟收到了几次请求，还得在工程里单独测试。

### 19. 怎样验证登录页的布局和交互？

演示里能看到按钮变灰、错误提示出现，却看不到提交回调收到了什么。利用第 18 章划分的职责，可以分别检查表单的布局、提交的数据和公共组件的影响范围。

#### 19.1 错误提示出现后，登录按钮会被遮住吗？

在同一张表单上，先显示「等待输入」，再切换到「凭据被拒绝」。两次都使用相同的窗口宽度和字号，收起键盘，等布局和动画结束后再测量。

下面的测试伪代码以表单顶部为坐标原点，向下为正。用「忘记密码？」作为参照物，因为它紧挨着提示区域的上方。

```text
表单.更新(Idle)
等待布局稳定()
原间距 = 登录按钮.顶边 − 忘记密码按钮.底边

表单.更新(Rejected)
等待布局稳定()
断言 行内提示可见且文字为「账号或密码错误」
断言 行内提示.顶边 ≥ 忘记密码按钮.底边
断言 登录按钮.顶边 ≥ 行内提示.底边
断言 登录按钮.顶边 − 忘记密码按钮.底边 > 原间距
```

试着把提示移到登录按钮后面。文字检查仍会通过，但按钮的顶边已经高于提示的底边，第三条断言会失败。再把提示放回原处，把提示和预期文字一起换成需要折行的长文案，检查按钮是否给第二行也留出了空间。

最后一条断言针对本文随内容展开的提示区。如果设计稿预留了固定的提示空间，短提示出现时按钮可以留在原处，只需检查提示能完整显示、控件之间没有重叠。

#### 19.2 键盘和按钮提交的是同一份输入吗？

给 `LoginForm` 换上测试回调，先准备一个空列表，每次收到提交就把示例值追加进去。由测试主动更新表单状态，就能控制提交中持续多久。

| 测试操作 | 预期记录 |
| :--- | :--- |
| 填入 `demo` 和 `wrong`，在密码框按「完成」 | 只有一条 `demo / wrong` |
| 把表单切到提交中，尝试再点「登录」 | 仍然只有一条 |
| 切到凭据被拒绝，把密码改成 `mvvm`，点击「登录」 | 新增一条 `demo / mvvm` |

如果第二条记录里的密码仍是 `wrong`，检查按钮回调是否在创建时就保存了密码。这个列表只用于示例数据，实际应用中不要记录用户密码。

还要单独验证 ViewModel 能否拦住重复请求。给 `LoginViewModel` 传入一个只统计调用次数、可以手动返回结果的模拟仓储。连续调用两次登录方法，第一次请求返回前，仓储的调用次数应为 1。让它返回「凭据被拒绝」，再提交一次，次数应增至 2。这样既检查了重复提交，也检查了失败后能否重试。

#### 19.3 改一个地方，哪些页面应该跟着变？

回到第 17 章的目录。改动 `DesignSystem/Components/` 里的主按钮样式，使用它的页面都应该变化。只改 `Register/` 里的表单，登录页和找回密码页应该保持原样。

可以先在单独打开的演示页里做个实验。用浏览器开发者工具把 `:root` 下的 `--button-radius` 从 `12px` 改成 `20px`，保持 `--input-radius` 不变。依次查看登录、找回密码和注册三个界面。蓝色按钮都换了圆角，登录页的输入框仍然保持原样。

在实际项目里，还可以按下面的范围检查改动。

| 改动或操作 | 预期结果 |
| :--- | :--- |
| 只给注册页新增确认密码框 | 登录和找回密码页的字段、焦点顺序保持不变 |
| 把验证码重发文案换成长句，缩窄窗口并弹出键盘 | 注册和找回密码两页的验证码行都能重新排列，当前字段和提交入口可达 |
| 切到深色主题 | 三页的底色、正文色和主按钮配色一起更新 |
| 快速连点两次「忘记密码？」 | 只打开一个找回密码页，取消一次就能回到原表单，已填内容仍在 |
| 在登录失败后找回密码并完成重置 | 回填已验证账号，清空旧密码和旧错误，焦点回到密码框 |
| 登录成功后执行返回操作 | 不会回到刚才的登录表单 |

如果只有登录按钮没换圆角，先检查登录页有没有覆盖公共样式。如果注册页加了一个字段，登录页也跟着多了一项，就检查是否把注册专用的内容写进了 `FormPage`。测试结果也能帮我们判断代码放得是否合适。

### 20. 总结与延伸阅读

拿到开头那张登录稿，可以先沿着用户的一次操作拆解页面。按「完成」时，表单要读到当前输入。密码错误时，提示要把按钮往下推，输入框还要保留原来的内容。改好密码再点「登录」，ViewModel 收到新值。登录成功后，应用入口切换到首页。

现在再接到「修改密码」的设计稿，就可以在 `Features/Auth/` 下新建 `ChangePassword/`，把页面、ViewModel 和这次操作的状态放在一起。页面沿用表单模板、密码框和主按钮，集中处理旧密码和新密码的填写顺序、错误提示以及保存后的去向。

想继续追踪提交后的请求，可以阅读[理解 App 中的 MVVM 架构](/posts/architecture/app-mvvm/)。先看第 6.4 节里登录和注册怎样共用账号仓储，再沿着登录方法追到数据层。

### 21. 引用资源

- [山野笔记 · 本文登录交互演示](/demos/app-mvvm-view.html)
- [Apple · Auto Layout 约束的组成](https://developer.apple.com/library/archive/documentation/UserExperience/Conceptual/AutolayoutPG/AnatomyofaConstraint.html)
- [Android Developers · 使用 ConstraintLayout 构建自适应界面](https://developer.android.com/develop/ui/views/layout/constraint-layout)
- [Flutter · 理解布局约束](https://docs.flutter.dev/ui/layout/constraints)
- [Apple UIKit · UIView](https://developer.apple.com/documentation/uikit/uiview)
- [Android Developers · FrameLayout](https://developer.android.com/reference/android/widget/FrameLayout)
- [Flutter API · Stack](https://api.flutter.dev/flutter/widgets/Stack-class.html)
- [Apple UIKit · UIStackView](https://developer.apple.com/documentation/uikit/uistackview)
- [Android Developers · LinearLayout](https://developer.android.com/reference/android/widget/LinearLayout)
- [Flutter API · Column](https://api.flutter.dev/flutter/widgets/Column-class.html)
- [Apple UIKit · UIScrollView](https://developer.apple.com/documentation/uikit/uiscrollview)
- [Android Developers · ScrollView](https://developer.android.com/reference/android/widget/ScrollView)
- [Flutter API · SingleChildScrollView](https://api.flutter.dev/flutter/widgets/SingleChildScrollView-class.html)
- [Apple UIKit · UIImageView](https://developer.apple.com/documentation/uikit/uiimageview)
- [Android Developers · ImageView](https://developer.android.com/reference/android/widget/ImageView)
- [Flutter API · Image](https://api.flutter.dev/flutter/widgets/Image-class.html)
- [Apple UIKit · UILabel](https://developer.apple.com/documentation/uikit/uilabel)
- [Android Developers · TextView](https://developer.android.com/reference/android/widget/TextView)
- [Flutter API · Text](https://api.flutter.dev/flutter/widgets/Text-class.html)
- [Apple UIKit · UITextField](https://developer.apple.com/documentation/uikit/uitextfield)
- [Android Developers · EditText](https://developer.android.com/reference/android/widget/EditText)
- [Flutter API · TextField](https://api.flutter.dev/flutter/material/TextField-class.html)
- [Apple UIKit · UIButton](https://developer.apple.com/documentation/uikit/uibutton)
- [Android Developers · Button](https://developer.android.com/reference/android/widget/Button)
- [Flutter API · FilledButton](https://api.flutter.dev/flutter/material/FilledButton-class.html)
- [Apple UIKit · UISwitch](https://developer.apple.com/documentation/uikit/uiswitch)
- [Android Developers · SwitchCompat](https://developer.android.com/reference/androidx/appcompat/widget/SwitchCompat)
- [Flutter API · Switch](https://api.flutter.dev/flutter/material/Switch-class.html)
- [Apple UIKit · UISlider](https://developer.apple.com/documentation/uikit/uislider)
- [Android Developers · SeekBar](https://developer.android.com/reference/android/widget/SeekBar)
- [Flutter API · Slider](https://api.flutter.dev/flutter/material/Slider-class.html)
- [Apple UIKit · UIDatePicker](https://developer.apple.com/documentation/uikit/uidatepicker)
- [Android Developers · DatePicker](https://developer.android.com/reference/android/widget/DatePicker)
- [Flutter API · CalendarDatePicker](https://api.flutter.dev/flutter/material/CalendarDatePicker-class.html)
- [Apple UIKit · UISearchBar](https://developer.apple.com/documentation/uikit/uisearchbar)
- [Android Developers · SearchView](https://developer.android.com/reference/android/widget/SearchView)
- [Flutter API · SearchBar](https://api.flutter.dev/flutter/material/SearchBar-class.html)
- [Apple UIKit · UITableView](https://developer.apple.com/documentation/uikit/uitableview)
- [Android Developers · RecyclerView](https://developer.android.com/reference/androidx/recyclerview/widget/RecyclerView)
- [Flutter API · ListView](https://api.flutter.dev/flutter/widgets/ListView-class.html)
- [Apple UIKit · UIRefreshControl](https://developer.apple.com/documentation/uikit/uirefreshcontrol)
- [Android Developers · SwipeRefreshLayout](https://developer.android.com/reference/androidx/swiperefreshlayout/widget/SwipeRefreshLayout)
- [Flutter API · RefreshIndicator](https://api.flutter.dev/flutter/material/RefreshIndicator-class.html)
- [Apple UIKit · UIProgressView](https://developer.apple.com/documentation/uikit/uiprogressview)
- [Android Developers · ProgressBar](https://developer.android.com/reference/android/widget/ProgressBar)
- [Flutter API · LinearProgressIndicator](https://api.flutter.dev/flutter/material/LinearProgressIndicator-class.html)
- [Apple UIKit · UIAlertController](https://developer.apple.com/documentation/uikit/uialertcontroller)
- [Android Developers · AlertDialog](https://developer.android.com/reference/android/app/AlertDialog)
- [Flutter API · AlertDialog](https://api.flutter.dev/flutter/material/AlertDialog-class.html)
- [Apple UIKit · UITabBar](https://developer.apple.com/documentation/uikit/uitabbar)
- [Android Developers · BottomNavigationView](https://developer.android.com/reference/com/google/android/material/bottomnavigation/BottomNavigationView)
- [Flutter API · NavigationBar](https://api.flutter.dev/flutter/material/NavigationBar-class.html)
- [Apple SwiftUI · Binding](https://developer.apple.com/documentation/swiftui/binding)
- [Android Developers · Compose 架构与单向数据流](https://developer.android.com/develop/ui/compose/architecture)
- [Android Developers · 双向数据绑定](https://developer.android.com/topic/libraries/data-binding/two-way)
- [Riverpod · Refs 与 ref.watch](https://riverpod.dev/docs/concepts2/refs)
- [Flutter · AnimatedSize](https://api.flutter.dev/flutter/widgets/AnimatedSize-class.html)
- [Apple UIKit · 用视图控制器管理视图](https://developer.apple.com/documentation/uikit/displaying-and-managing-views-with-a-view-controller)
- [Android Developers · Fragment 及其视图的生命周期](https://developer.android.com/guide/fragments/lifecycle)
- [Flutter API · State 生命周期](https://api.flutter.dev/flutter/widgets/State-class.html)
- [Apple UIKit · 通过 Unwind Segue 返回并传递数据](https://developer.apple.com/documentation/uikit/dismissing-a-view-controller-with-an-unwind-segue)
- [Android Developers · 在 Fragment 之间传递结果](https://developer.android.com/guide/fragments/communicate)
- [Flutter · 从页面返回数据](https://docs.flutter.dev/cookbook/navigation/returning-data)
- [Design Tokens Community Group · Design Tokens Format Module 2025.10](https://www.designtokens.org/tr/2025.10/format/)
- [Apple UIKit · 支持深色模式](https://developer.apple.com/documentation/uikit/supporting-dark-mode-in-your-interface)
- [Android Developers · Compose 中的 Material Design 3](https://developer.android.com/develop/ui/compose/designsystems/material3)
- [Flutter · 使用主题共享颜色和文字样式](https://docs.flutter.dev/cookbook/design/themes)
- [Apple Xcode · 使用字符串目录管理翻译和复数形式](https://developer.apple.com/documentation/Xcode/localizing-and-varying-text-with-a-string-catalog)
- [Android Developers · 应用本地化与语言资源](https://developer.android.com/guide/topics/resources/localization)
- [Flutter · 应用国际化](https://docs.flutter.dev/ui/internationalization)
- [Apple Xcode · 使用资源目录管理素材](https://developer.apple.com/documentation/xcode/managing-assets-with-asset-catalogs)
- [Android Developers · 组织应用资源与备选资源](https://developer.android.com/guide/topics/resources/providing-resources)
- [Flutter · 添加资源和图片](https://docs.flutter.dev/ui/assets/assets-and-images)
- [Android Developers · 适配不同的显示尺寸](https://developer.android.com/develop/ui/compose/layouts/adaptive/support-different-screen-sizes)
- [Android Developers · 窗口边衬与系统遮挡区域](https://developer.android.com/develop/ui/compose/system/insets)
- 《iOS 项目规范》（项目内部资料）第 2 章目录组织、第 4.3 节异步状态、第 7 章国际化与第 8 章 UI 及交互规范
- [Unicode ICU · 消息格式与复数规则](https://unicode-org.github.io/icu/userguide/format_parse/messages/)
- [理解 App 中的 MVVM 架构](/posts/architecture/app-mvvm/)
