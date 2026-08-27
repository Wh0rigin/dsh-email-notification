# DeepSeek Email Notification

`dsh-email-notification` 为 DeepSeek Harness 提供可选的 `Email` 会话模式：任务真正完成后，插件将本轮用户请求和
AI 最终回复整理成完成摘要，通过 SMTP 发送到用户配置的收件邮箱。普通模式不会发送邮件。

## 安装到 DSH

将插件发布到目标部署可访问的插件仓库，或准备好插件包/目录后，在运行 DSH Web 的 profile 中安装：

```powershell
dsh plugin --profile <profile> add <plugin-package-or-source>
```

`<profile>` 是承载 DSH Web 的 profile；`<plugin-package-or-source>` 可以是已发布的插件包名、仓库提供的插件标识，
或部署工具支持的本地/远程包来源。安装完成后，用下面的命令确认插件已被加载：

下面是几种可直接参考的安装方式。示例中的 `web` 和 `production` 只是 profile 名称示例，请替换成实际使用的
profile；如果插件包发布在私有仓库，还需要先按该仓库的要求完成登录或配置访问凭据。

```powershell
# 安装已发布的插件包
dsh plugin --profile web add dsh-email-notification

# 安装指定版本
dsh plugin --profile production add dsh-email-notification@0.2.0

# 从 GitHub 仓库安装
dsh plugin --profile web add https://github.com/Wh0rigin/dsh-email-notification.git

# 从远程 tarball 安装
dsh plugin --profile production add https://plugins.example.com/dsh-email-notification-0.2.0.tgz

# 从本地插件目录安装（适合开发或内网部署）
dsh plugin --profile web add "file:/opt/dsh/plugins/dsh-email-notification"
```

Windows 本地目录可以使用 `file:` 前缀和正斜杠，例如：

```powershell
dsh plugin --profile web add "file:C:/dsh/plugins/dsh-email-notification"
```

```powershell
dsh plugin --profile <profile> list
```

输出中应包含 `dsh-email-notification`。插件会在首次启动时创建 DSH 的 `agent-presets/email` 预设；重启 DSH Web
后，新建会话时即可在 Agent 预设选择器中选择 **Email**。插件仅在选择 **Email** 的会话中发送邮件。

如果 DSH Web 在安装前已经运行，安装或更新插件后需要重启对应 profile，使新的浏览器端 bundle 和 Agent 预设生效：

```powershell
dsh --profile <profile> --no-open
```

更新已经安装的同名插件时，可以先移除旧版本，再使用新的包来源安装：

```powershell
dsh plugin --profile <profile> remove dsh-email-notification
dsh plugin --profile <profile> add <plugin-package-or-source>
```

插件通过 DSH 提供的 Host/Client 扩展接口加载配置卡片，不需要修改 DSH Web 页面源码。

## 配置

启动 `dsh --profile <profile>` 后，打开 **设置 → 插件 → 插件配置 → Email 通知**，展开配置卡片并填写：

- 启用邮件通知
- SMTP 服务器、端口和安全方式（QQ 邮箱通常是 `smtp.qq.com`、`465`、`SSL`）
- SMTP 用户名和发件邮箱
- 一个或多个收件邮箱（多个地址用英文逗号分隔）
- SMTP 授权码

点击 **保存** 后，新建会话时在模式选择器中选择 **Email**。当前会话完成后，插件会自动整理本轮任务和 AI 最终回复，
然后发送完成总结。授权码通过 DSH credentials 保存，只显示“已配置/未配置”状态，不会通过普通配置接口回传。

如果任务完成后没有收到邮件，请确认邮件通知开关已打开、SMTP 用户名填写完整邮箱地址（例如 `805935229@qq.com`）、
授权码状态显示为“已配置”，并检查 DSH Web 启动窗口中的 `dsh-email-notification` 警告。QQ 邮箱通常要求使用 SMTP
授权码而不是网页登录密码；修改配置后要点击 **保存**，正在运行的任务不会补发历史通知。

## 界面使用示例

### 选择 Email 模式

新建会话时，点击输入框上方的模式选择器，在列表中选择 **Email**。截图中的 Email 模式说明为“任务完成后将 AI 完成总结发送到配置的收件邮箱”。

![在新建会话中选择 Email 模式](res/chooseMode.png)

选择 Email 模式只对当前新建会话生效；已经运行的会话不会因为之后切换默认 Agent 预设而改变模式。

### 打开 Email 通知配置

点击左下角 **设置**，进入 **插件**，保持在 **插件配置** 标签页，即可看到 **Email 通知** 卡片。点击卡片右侧的展开按钮，
即可编辑邮件通知开关、SMTP 参数、邮箱地址和授权码。

![在插件配置中打开 Email 通知](res/chooseSetting.png)

对于不使用 DSH Web 配置页面的部署，也可以直接调用发送器：

1. 复制配置模板：

   `Copy-Item config/email.config.example.json config/email.config.json`

2. 编辑 `config/email.config.json`：

   - `enabled`：设为 `true` 才会发送。
   - `smtp.host`：SMTP 服务器，例如 QQ 邮箱使用 `smtp.qq.com`。
   - `smtp.port` 和 `smtp.security`：常用组合为 `465` + `ssl`，或 `587` + `starttls`。
   - `smtp.username`：SMTP 登录邮箱。
   - `smtp.authorizationCode`：邮箱服务商生成的 SMTP 授权码/应用专用密码，不是网页登录密码。
   - `senderEmail`：发件地址，通常与登录邮箱相同。
   - `recipients`：一个或多个收件地址。
   - `subjectPrefix`：邮件主题前缀。

真实配置文件已被 `.gitignore` 忽略。生产环境推荐不保存授权码，而是设置
`DSH_EMAIL_AUTH_CODE` 环境变量；其它配置也可用以下同名环境变量覆盖：

- `DSH_EMAIL_ENABLED`
- `DSH_EMAIL_SMTP_HOST`
- `DSH_EMAIL_SMTP_PORT`
- `DSH_EMAIL_SMTP_SECURITY`
- `DSH_EMAIL_SMTP_USERNAME`
- `DSH_EMAIL_SENDER`
- `DSH_EMAIL_RECIPIENTS`（多个地址用英文逗号分隔）
- `DSH_EMAIL_SUBJECT_PREFIX`
- `DSH_EMAIL_TIMEOUT_SECONDS`

## 测试配置

不连接 SMTP 的配置检查：

`python scripts/send_completion.py --config config/email.config.json --summary "配置测试" --dry-run`

配置正确后，命令会输出服务器、收件人、主题和正文，但不会输出授权码，也不会建立网络连接。真实发送：

`python scripts/send_completion.py --config config/email.config.json --summary-file completion.txt`

## 手动调用发送器

发送器仍支持手动处理一个完成事件：

`python scripts/send_completion.py --config config/email.config.json --event-file <event-file>`

事件文件使用 UTF-8 JSON，至少包含 `summary`，推荐包含 `sessionId` 和 `taskTitle`：

```json
{
  "event": "task.completed",
  "sessionId": "session-123",
  "taskTitle": "实现邮箱通知",
  "summary": "已完成插件结构、SMTP 配置和发送器，并通过 dry-run 验证。"
}
```

只有 `task.completed` 且任务状态确实为 `completed` 时才发送。发送结果通过进程退出码返回：`0` 表示已发送或
功能已禁用，`2` 表示配置、事件或 SMTP 错误。

## 开发验证

在插件源代码目录运行：

`python -m unittest discover -s tests -v`

如果部署环境提供 DSH 插件校验器，再运行：

`python <plugin-creator-path>/scripts/validate_plugin.py <plugin-path>`
