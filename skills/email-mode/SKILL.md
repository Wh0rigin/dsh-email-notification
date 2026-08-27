---
name: email-mode
description: Use the selectable Email mode to send a completion summary to configured recipients after a DeepSeek harness task finishes.
---

# Email mode

This plugin adds the `Email` mode described by `config/mode.json`. The host should expose it as a
user-selectable session mode and pass a `task.completed` event to the completion handler.

## Activation

- Send an email only when the user selected `Email` mode or explicitly used `/email`.
- Keep Email mode scoped to the current session. Do not change the behavior of normal mode.
- Check `config/email.config.json` before starting work. Never display the authorization code in chat,
  logs, event payloads, or the completion email.

## Completion lifecycle

When the task is genuinely complete, and not merely waiting for clarification or approval:

1. Summarize what was done from the actual session: requested goal, implementation or decisions,
   files or resources changed, validation performed, and any remaining caveat.
2. Preserve important paths, commands, and test results, but exclude passwords, access tokens,
   authorization codes, private prompts, and unrelated conversation content.
3. Emit a `task.completed` event containing `sessionId`, optional `taskTitle`, and the generated
   `summary` string.
4. Run the handler from the plugin root:

   `python scripts/send_completion.py --config config/email.config.json --event-file <event-file>`

Tell the user in chat whether delivery succeeded. If SMTP delivery fails, report the failure without
retrying indefinitely; the task itself remains complete.

## Configuration

Copy `config/email.config.example.json` to `config/email.config.json` and fill in the SMTP provider's
app password or authorization code. For QQ Mail, the usual settings are `smtp.qq.com`, port `465`,
and `ssl`. The local config file is ignored by Git. Environment variables documented in `README.md`
can be used instead for the secret.

Do not send completion messages in normal mode.
