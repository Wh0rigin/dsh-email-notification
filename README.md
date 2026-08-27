# DeepSeek Email Notification

`dsh-email-notification` 为 DeepSeek Harness 提供可选的 `Email` 会话模式：任务真正完成后，插件将本轮用户请求和
AI 最终回复整理成完成摘要，通过 SMTP 发送到用户配置的收件邮箱。普通模式不会发送邮件。

## 安装到 DSH

在插件目录的上级目录执行以下命令，将本地插件安装到 DSH 的 `web` profile：

```powershell
dsh plugin --profile web add "file:C:\Users\Administrator\Desktop\dsh-notification\dsh-email-notification"
```

安装完成后，用下面的命令确认插件已被 DSH 加载：

```powershell
dsh plugin --profile web list
```

输出中应包含 `dsh-email-notification@file:...`。插件会安装到 DSH 的 `web` profile，并在首次启动时创建
`$DSH_HOME/.agent-presets/email`。重启 DSH Web 后，新建会话时即可在 agent preset 选择器中选择 `Email`。
插件仅在选择 `Email` 的会话中发送邮件。

## 配置

启动 `dsh --profile web` 后，打开设置中的插件配置，找到 `dsh-email-notification`，填写 SMTP 服务器、邮箱、
收件邮箱和授权码。授权码字段是 secret，不会通过 DSH 配置接口回传。

也可以使用旧版 JSON 配置发送器：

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

在插件根目录运行：

`python -m unittest discover -s tests -v`

再运行官方插件校验器：

`python C:/Users/Administrator/.codex/skills/.system/plugin-creator/scripts/validate_plugin.py .`
