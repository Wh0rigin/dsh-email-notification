import { spawn } from "node:child_process";
import { cp, mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import z from "@deepseek-ai/schemastery";
import { dshHomePath } from "@deepseek-ai/dsh-home-paths";
import { settingsNamespace } from "@deepseek-ai/dsh-settings";

const name = "dsh-email-notification";
const SETTINGS_NAMESPACE = settingsNamespace(name);
const EMAIL_PRESET_ID = "email";
const DEFAULT_AUTHORIZATION_CODE_ENV = "DSH_EMAIL_AUTH_CODE";
const SCRIPT_PATH = fileURLToPath(new URL("./scripts/send_completion.py", import.meta.url));
const PRESET_SOURCE = fileURLToPath(new URL("./config/agent-presets/email", import.meta.url));
const EmailSettingsSchema = z.object({
  enabled: z.boolean().default(false),
  smtp: z.object({
    host: z.string().default("smtp.qq.com"),
    port: z.number().min(1).max(65535).default(465),
    security: z.union(["ssl", "starttls", "none"]).default("ssl"),
    username: z.string().default(""),
    authorizationCode: z.string().role("secret")
  }),
  smtpHost: z.string(),
  smtpPort: z.number().min(1).max(65535),
  smtpSecurity: z.union(["ssl", "starttls", "none"]),
  smtpUsername: z.string(),
  authorizationCodeEnv: z.string().role("credential-ref").default(DEFAULT_AUTHORIZATION_CODE_ENV),
  senderEmail: z.string().default(""),
  recipients: z.array(z.string()).default([]),
  subjectPrefix: z.string().default("[DeepSeek] Task completed"),
  timeoutSeconds: z.number().min(0.1).max(300).default(30)
});

function contentText(content) {
  if (!Array.isArray(content)) return "";
  return content
    .filter((block) => block && block.type === "text" && typeof block.text === "string")
    .map((block) => block.text)
    .join("")
    .trim();
}

function messageText(message) {
  return contentText(message?.content);
}

function limitText(value, limit) {
  if (value.length <= limit) return value;
  return `${value.slice(0, limit)}\n\n[内容已截断]`;
}

function turnEvents(session, turn) {
  const allEvents = session.events;
  let endIndex = -1;
  let startIndex = -1;
  for (let index = 0; index < allEvents.length; index += 1) {
    const event = allEvents[index];
    if (event.type === "turn/start" && event.data?.turn === turn) startIndex = index;
    if (event.type === "turn/end" && event.data?.turn === turn) endIndex = index;
  }
  const from = startIndex < 0 ? 0 : startIndex + 1;
  const to = endIndex < 0 ? allEvents.length : endIndex + 1;
  return allEvents.slice(from, to);
}

function sessionSummary(session, turn) {
  const events = turnEvents(session, turn);
  const userRequest = events
    .filter((event) => event.type === "user/message" && event.data?.source?.kind === "user")
    .map((event) => messageText(event.data))
    .find(Boolean) ?? "当前任务";
  const assistantMessages = events
    .filter((event) => event.type === "assistant/message" && !event.data?.interrupted)
    .map((event) => messageText(event.data?.message))
    .filter(Boolean);
  const tools = [...new Set(events
    .filter((event) => event.type === "tool/call" && typeof event.data?.name === "string")
    .map((event) => event.data.name))];
  const answer = assistantMessages.at(-1) ?? "AI 已完成本轮处理。";
  const sections = [
    `任务：${limitText(userRequest, 4000)}`,
    `AI 完成总结：\n${limitText(answer, 80_000)}`
  ];
  if (tools.length > 0) sections.push(`本轮调用工具：${tools.join(", ")}`);
  return {
    taskTitle: limitText(userRequest.split(/\r?\n/u)[0].trim() || "当前任务", 120),
    summary: sections.join("\n\n")
  };
}

function completionEvent(session, turn) {
  const { taskTitle, summary } = sessionSummary(session, turn);
  return {
    event: "task.completed",
    status: "completed",
    sessionId: session.id,
    taskTitle,
    summary
  };
}

function smtpTransportConfig(settings) {
  const legacy = settings.smtp ?? {};
  return {
    host: settings.smtpHost ?? legacy.host,
    port: settings.smtpPort ?? legacy.port,
    security: settings.smtpSecurity ?? legacy.security,
    username: settings.smtpUsername ?? legacy.username
  };
}

function sanitizedError(error) {
  return String(error instanceof Error ? error.message : error).replace(/\s+/gu, " ").slice(0, 2000);
}

function runSender(args, authorizationCode, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.env.DSH_EMAIL_PYTHON || "python", args, {
      cwd,
      env: { ...process.env, DSH_EMAIL_AUTH_CODE: authorizationCode },
      stdio: ["ignore", "ignore", "pipe"],
      windowsHide: true
    });
    let stderr = "";
    child.stderr?.setEncoding("utf8");
    child.stderr?.on("data", (chunk) => {
      stderr += chunk;
    });
    child.once("error", reject);
    child.once("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(stderr.trim() || `sender exited with code ${String(code)}`));
    });
  });
}

async function sendCompletion(settings, session, turn) {
  const tempDirectory = await mkdtemp(join(tmpdir(), "dsh-email-notification-"));
  try {
    const configPath = join(tempDirectory, "email.config.json");
    const eventPath = join(tempDirectory, "completion.json");
    const smtp = smtpTransportConfig(settings);
    const config = {
      enabled: settings.enabled,
      smtp: {
        host: smtp.host,
        port: smtp.port,
        security: smtp.security,
        username: smtp.username,
        authorizationCode: ""
      },
      senderEmail: settings.senderEmail,
      recipients: settings.recipients,
      subjectPrefix: settings.subjectPrefix,
      timeoutSeconds: settings.timeoutSeconds
    };
    await Promise.all([
      writeFile(configPath, JSON.stringify(config), "utf8"),
      writeFile(eventPath, JSON.stringify(completionEvent(session, turn)), "utf8")
    ]);
    await runSender([
      SCRIPT_PATH,
      "--config",
      configPath,
      "--event-file",
      eventPath
    ], settings.smtp.authorizationCode ?? "", tempDirectory);
  } finally {
    await rm(tempDirectory, { recursive: true, force: true });
  }
}

async function resolveAuthorizationCode(settings, credentials) {
  const reference = settings.authorizationCodeEnv ?? DEFAULT_AUTHORIZATION_CODE_ENV;
  if (credentials !== undefined) {
    const resolved = await credentials.resolve(reference);
    if (resolved?.value) return resolved.value;
  }
  return settings.smtp.authorizationCode ?? "";
}

async function ensureEmailPreset() {
  const userPresetRoot = dshHomePath(".agent-presets");
  const target = join(userPresetRoot, EMAIL_PRESET_ID);
  try {
    await stat(target);
    return;
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  await mkdir(userPresetRoot, { recursive: true });
  try {
    await cp(PRESET_SOURCE, target, { recursive: true, force: false, errorOnExist: true });
  } catch (error) {
    if (error?.code !== "EEXIST") throw error;
  }
}

async function apply(ctx) {
  await ensureEmailPreset();
  const emailSessions = new Set();
  const notifiedTurns = new Set();
  ctx.inject(["settings"], (settingsCtx) => {
    const settings = settingsCtx.settings.register(SETTINGS_NAMESPACE, EmailSettingsSchema);
    settingsCtx.on("session/created", (session) => {
      if (session.header.agentPreset === EMAIL_PRESET_ID) emailSessions.add(session.id);
    });
    settingsCtx.on("session/disposed", (session) => {
      emailSessions.delete(session.id);
      for (const key of notifiedTurns) {
        if (key.startsWith(`${session.id}:`)) notifiedTurns.delete(key);
      }
    });
    settingsCtx.on("session/event", (session, event) => {
      if (event.type === "agent-preset/selected") {
        if (event.data.agentPreset === EMAIL_PRESET_ID) emailSessions.add(session.id);
        else emailSessions.delete(session.id);
        return;
      }
      if (event.type !== "turn/end" || event.data.reason?.kind !== "completed") return;
      if (!emailSessions.has(session.id) || !settings.get().enabled) return;
      const key = `${session.id}:${String(event.data.turn)}`;
      if (notifiedTurns.has(key)) return;
      notifiedTurns.add(key);
      const currentSettings = settings.get();
      resolveAuthorizationCode(currentSettings, ctx.get("credentials")).then((authorizationCode) => {
        return sendCompletion({ ...currentSettings, smtp: { ...currentSettings.smtp, authorizationCode } }, session, event.data.turn);
      }).catch((error) => {
        ctx.logger.warn(`dsh-email-notification: ${sanitizedError(error)}`);
      });
    });
  });
}

export { EmailSettingsSchema, apply, completionEvent, name, sessionSummary, smtpTransportConfig };
export default apply;
