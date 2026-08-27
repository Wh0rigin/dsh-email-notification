window.__ModuleLoader__.load({
  id: "dsh-email-notification",
  factory: (require) => {
    const React = require("react");
    const SETTINGS_NAMESPACE = "dsh-email-notification";
    const AUTHORIZATION_CODE_REF = "DSH_EMAIL_AUTH_CODE";
    const DEFAULTS = {
      enabled: false,
      smtpHost: "smtp.qq.com",
      smtpPort: 465,
      smtpSecurity: "ssl",
      smtpUsername: "",
      senderEmail: "",
      recipients: [],
      subjectPrefix: "[DeepSeek] Task completed",
      timeoutSeconds: 30
    };
    const FIELD_DEFINITIONS = [
      { field: "enabled", type: "checkbox", label: "enabled", hint: "enabledHint" },
      { field: "smtpHost", type: "text", label: "smtpHost", hint: "smtpHostHint" },
      { field: "smtpPort", type: "number", label: "smtpPort", hint: "smtpPortHint" },
      { field: "smtpSecurity", type: "select", label: "smtpSecurity", hint: "smtpSecurityHint" },
      { field: "smtpUsername", type: "text", label: "smtpUsername", hint: "smtpUsernameHint" },
      { field: "senderEmail", type: "text", label: "senderEmail", hint: "senderEmailHint" },
      { field: "recipients", type: "text", label: "recipients", hint: "recipientsHint" },
      { field: "subjectPrefix", type: "text", label: "subjectPrefix", hint: "subjectPrefixHint" },
      { field: "timeoutSeconds", type: "number", label: "timeoutSeconds", hint: "timeoutSecondsHint" }
    ];
    const en = {
      title: "Email notification",
      description: "Send an AI completion summary after an Email-mode task finishes.",
      enabled: "Enable notifications",
      enabledHint: "Only Email-mode sessions send notifications.",
      smtpHost: "SMTP server",
      smtpHostHint: "For QQ Mail, use smtp.qq.com.",
      smtpPort: "SMTP port",
      smtpPortHint: "Common ports are 465 for SSL and 587 for STARTTLS.",
      smtpSecurity: "SMTP security",
      smtpSecurityHint: "Choose the connection security used by your mail provider.",
      smtpUsername: "SMTP username",
      smtpUsernameHint: "Usually the full sender email address.",
      senderEmail: "Sender email",
      senderEmailHint: "The From address shown in the message.",
      recipients: "Recipient emails",
      recipientsHint: "Separate multiple addresses with commas.",
      authorizationCode: "SMTP authorization code",
      authorizationCodeHint: "Stored in DSH credentials and never returned to the browser.",
      authorizationCodeSet: "Configured",
      authorizationCodeUnset: "Not configured",
      subjectPrefix: "Subject prefix",
      subjectPrefixHint: "Prefix used for completion email subjects.",
      timeoutSeconds: "SMTP timeout (seconds)",
      timeoutSecondsHint: "How long the sender waits for the SMTP server.",
      ssl: "SSL",
      starttls: "STARTTLS",
      none: "None",
      overridden: "Overridden",
      reset: "Reset",
      save: "Save",
      saving: "Saving…",
      discard: "Discard",
      unsaved: "Unsaved",
      readOnly: "This deployment stores settings read-only.",
      saveFailed: "Some values were not accepted; they remain available for correction.",
      invalid: "Enter a valid value.",
      expand: "Show settings",
      collapse: "Hide settings"
    };
    const zh = {
      title: "Email 通知",
      description: "Email 模式任务完成后发送 AI 完成总结。",
      enabled: "启用邮件通知",
      enabledHint: "只有选择 Email 模式的会话会发送通知。",
      smtpHost: "SMTP 服务器",
      smtpHostHint: "QQ 邮箱使用 smtp.qq.com。",
      smtpPort: "SMTP 端口",
      smtpPortHint: "常用端口：SSL 使用 465，STARTTLS 使用 587。",
      smtpSecurity: "SMTP 安全方式",
      smtpSecurityHint: "选择邮箱服务商要求的连接安全方式。",
      smtpUsername: "SMTP 用户名",
      smtpUsernameHint: "通常填写完整的发件邮箱地址。",
      senderEmail: "发件邮箱",
      senderEmailHint: "邮件中显示的发件人地址。",
      recipients: "收件邮箱",
      recipientsHint: "多个邮箱使用英文逗号分隔。",
      authorizationCode: "SMTP 授权码",
      authorizationCodeHint: "保存在 DSH 凭据中，不会回传给浏览器。",
      authorizationCodeSet: "已配置",
      authorizationCodeUnset: "未配置",
      subjectPrefix: "邮件主题前缀",
      subjectPrefixHint: "完成通知邮件使用的主题前缀。",
      timeoutSeconds: "SMTP 超时（秒）",
      timeoutSecondsHint: "等待 SMTP 服务器响应的最长时间。",
      ssl: "SSL",
      starttls: "STARTTLS",
      none: "无加密",
      overridden: "已覆盖",
      reset: "恢复默认",
      save: "保存",
      saving: "保存中…",
      discard: "放弃修改",
      unsaved: "未保存",
      readOnly: "本部署的设置为只读。",
      saveFailed: "部分值未被接受，已保留供你修改。",
      invalid: "请输入有效值。",
      expand: "展开设置",
      collapse: "收起设置"
    };
    function createStore(initial) {
      let snapshot = initial;
      const listeners = new Set();
      return {
        getSnapshot: () => snapshot,
        subscribe: (listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        set: (next) => {
          snapshot = next;
          for (const listener of listeners) listener();
        }
      };
    }
    function hasOwn(value, field) {
      return value !== null && typeof value === "object" && Object.hasOwn(value, field);
    }
    function valuesEqual(left, right) {
      return JSON.stringify(left) === JSON.stringify(right);
    }
    function installStyles() {
      if (typeof document === "undefined" || document.querySelector("style[data-plugin-css=dsh-email-notification]") !== null) return;
      const style = document.createElement("style");
      style.dataset.pluginCss = "dsh-email-notification";
      style.textContent = [
        ".dsh-email-card{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);border-radius:12px;list-style:none;transition:border-color .16s,background .16s}",
        ".dsh-email-card:hover{border-color:var(--dsw-alias-label-dimmed)}",
        ".dsh-email-card-open{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-label-dimmed)}",
        ".dsh-email-header{appearance:none;width:100%;font:inherit;color:inherit;text-align:left;cursor:pointer;background:transparent;border:0;border-radius:12px;align-items:center;gap:12px;padding:14px 16px;display:flex}",
        ".dsh-email-header:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}",
        ".dsh-email-head{flex-direction:column;flex:1;gap:4px;min-width:0;display:flex}",
        ".dsh-email-name{color:var(--dsw-alias-label-primary);font-size:15px;font-weight:600;line-height:1.4}",
        ".dsh-email-description{color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:1.5}",
        ".dsh-email-pending{white-space:nowrap;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary);border-radius:999px;padding:1px 8px;font-size:11px;font-weight:500;line-height:17px}",
        ".dsh-email-chevron{color:var(--dsw-alias-label-tertiary);transition:transform .16s}",
        ".dsh-email-chevron-open{transform:rotate(180deg)}",
        ".dsh-email-body{border-top:1px solid var(--dsw-alias-border-l2);margin:0 16px;padding-bottom:8px}",
        ".dsh-email-field{flex-direction:column;gap:6px;padding:12px 0;display:flex}",
        ".dsh-email-field+.dsh-email-field{border-top:1px solid var(--dsw-alias-border-l2)}",
        ".dsh-email-label{color:var(--dsw-alias-label-primary);font-size:13px;font-weight:500;line-height:1.5}",
        ".dsh-email-input{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);height:34px;font:inherit;color:var(--dsw-alias-label-primary);border-radius:8px;padding:0 12px;font-size:13px;line-height:1.5}",
        ".dsh-email-input:focus-visible{border-color:var(--dsw-alias-brand-primary);outline:none}",
        ".dsh-email-input:disabled{color:var(--dsw-alias-label-tertiary);cursor:default}",
        ".dsh-email-input-invalid{border-color:var(--dsw-alias-label-error)}",
        ".dsh-email-checkbox{align-items:center;gap:8px;display:flex}",
        ".dsh-email-checkbox input{width:16px;height:16px}",
        ".dsh-email-meta{align-items:center;gap:8px;display:flex}",
        ".dsh-email-badge{white-space:nowrap;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary);border-radius:999px;padding:1px 8px;font-size:11px;font-weight:500;line-height:17px}",
        ".dsh-email-badge-muted{white-space:nowrap;color:var(--dsw-alias-label-tertiary);border-radius:999px;padding:1px 8px;font-size:11px;line-height:17px}",
        ".dsh-email-reset{font:inherit;color:var(--dsw-alias-label-secondary);cursor:pointer;background:transparent;border:0;padding:0;font-size:12px;line-height:1.5}",
        ".dsh-email-reset:disabled{cursor:default}",
        ".dsh-email-hint{color:var(--dsw-alias-label-tertiary);margin:0;font-size:12px;line-height:1.5}",
        ".dsh-email-error{color:var(--dsw-alias-label-error);margin:0;font-size:12px;line-height:1.5}",
        ".dsh-email-footer{border-top:1px solid var(--dsw-alias-border-l2);justify-content:flex-end;align-items:center;gap:8px;padding:12px 0 4px;display:flex}",
        ".dsh-email-footer-error{min-width:0;color:var(--dsw-alias-label-error);flex:1;margin:0;font-size:12px;line-height:1.5}",
        ".dsh-email-button{appearance:none;font:inherit;cursor:pointer;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;padding:5px 14px;font-size:13px;line-height:1.5}",
        ".dsh-email-button:disabled{opacity:.4;cursor:default}",
        ".dsh-email-save{background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-layer-3);border-color:transparent}",
        ".dsh-email-discard{color:var(--dsw-alias-label-secondary);background:transparent}"
      ].join("");
      document.head.appendChild(style);
    }
    function defaultValue(field) {
      return DEFAULTS[field];
    }
    function settingsValue(settings, field) {
      const legacySmtp = settings.smtp ?? {};
      if (settings[field] !== undefined) return settings[field];
      const legacyField = {
        smtpHost: "host",
        smtpPort: "port",
        smtpSecurity: "security",
        smtpUsername: "username"
      }[field];
      if (legacyField !== undefined && legacySmtp[legacyField] !== undefined) return legacySmtp[legacyField];
      return defaultValue(field);
    }
    function formatValue(field, value) {
      if (field === "enabled") return value === true ? "true" : "false";
      if (field === "recipients") return Array.isArray(value) ? value.join(", ") : "";
      return value === undefined || value === null ? "" : String(value);
    }
    function parseValue(field, text) {
      if (field === "enabled") return { valid: text === "true" || text === "false", value: text === "true" };
      if (field === "smtpSecurity") return text === "ssl" || text === "starttls" || text === "none" ? { valid: true, value: text } : { valid: false };
      if (field === "smtpPort") {
        if (text.trim() === "") return { valid: true, clear: true };
        const value = Number(text);
        return Number.isInteger(value) && value >= 1 && value <= 65535 ? { valid: true, value } : { valid: false };
      }
      if (field === "timeoutSeconds") {
        if (text.trim() === "") return { valid: true, clear: true };
        const value = Number(text);
        return Number.isFinite(value) && value >= 0.1 && value <= 300 ? { valid: true, value } : { valid: false };
      }
      if (field === "recipients") {
        const value = text.split(/[,\n]/u).map((item) => item.trim()).filter(Boolean);
        return { valid: true, value, clear: text.trim() === "" };
      }
      return { valid: true, value: text, clear: text === "" };
    }
    function baseValue(snapshot, field) {
      const base = snapshot.base;
      if (base !== null && typeof base === "object" && base[field] !== undefined) return base[field];
      return defaultValue(field);
    }
    function userOverride(snapshot, field) {
      const user = snapshot.user;
      if (hasOwn(user, field)) return true;
      const legacyField = {
        smtpHost: "host",
        smtpPort: "port",
        smtpSecurity: "security",
        smtpUsername: "username"
      }[field];
      return legacyField !== undefined && hasOwn(user?.smtp, legacyField);
    }
    class EmailCardController {
      constructor(scope, api) {
        this.scope = scope;
        this.api = api;
        this.drafts = new Map();
        this.authorizationCodeDraft = "";
        this.credential = { configured: false, writable: true };
        this.saving = false;
        this.failed = false;
        this.store = createStore(this.snapshot());
        this.unsubscribe = scope.subscribe(() => this.publish());
        this.refreshCredential();
      }
      dispose() {
        this.unsubscribe();
      }
      inject() {
        return {
          hooks: { emailCard: this.store },
          edit: (field, text) => this.edit(field, text),
          editSecret: (text) => this.editSecret(text),
          resetField: (field) => this.resetField(field),
          save: () => this.save(),
          discard: () => this.discard()
        };
      }
      snapshot() {
        const scopeSnapshot = this.scope.getSnapshot();
        const settings = scopeSnapshot.value ?? {};
        const fields = {};
        for (const definition of FIELD_DEFINITIONS) {
          const fieldName = definition.field;
          const draft = this.drafts.get(fieldName);
          const value = settingsValue(settings, fieldName);
          const text = draft === undefined ? formatValue(fieldName, value) : draft.text;
          const parsed = parseValue(fieldName, text);
          fields[fieldName] = {
            text,
            invalid: draft !== undefined && !parsed.valid,
            overridden: draft !== undefined ? !draft.clear && parsed.valid && !parsed.clear : userOverride(scopeSnapshot, fieldName)
          };
        }
        return {
          available: scopeSnapshot.status === "ready",
          writable: scopeSnapshot.writable,
          dirty: this.drafts.size > 0 || this.authorizationCodeDraft.length > 0,
          invalid: Object.values(fields).some((field) => field.invalid),
          saving: this.saving,
          failed: this.failed,
          fields,
          authorizationCode: {
            text: this.authorizationCodeDraft,
            configured: this.credential.configured,
            writable: this.credential.writable
          }
        };
      }
      publish() {
        this.store.set(this.snapshot());
      }
      edit(field, text) {
        this.failed = false;
        this.drafts.set(field, { text, clear: false });
        this.publish();
      }
      editSecret(text) {
        this.failed = false;
        this.authorizationCodeDraft = text;
        this.publish();
      }
      resetField(field) {
        this.failed = false;
        this.drafts.set(field, { text: formatValue(field, baseValue(this.scope.getSnapshot(), field)), clear: true });
        this.publish();
      }
      discard() {
        this.drafts.clear();
        this.authorizationCodeDraft = "";
        this.failed = false;
        this.publish();
      }
      async refreshCredential(reference = AUTHORIZATION_CODE_REF) {
        if (reference !== AUTHORIZATION_CODE_REF || this.api.credentials === undefined) return;
        try {
          const response = await this.api.credentials.describe({ refs: [AUTHORIZATION_CODE_REF] });
          if (!response.result.ok) return;
          const value = response.result.value.credentials[AUTHORIZATION_CODE_REF];
          this.credential = {
            configured: value?.configured === true,
            writable: value?.writable !== false
          };
          this.publish();
        } catch (_error) {}
      }
      async save() {
        if (this.saving || !this.scope.getSnapshot().writable) return;
        this.saving = true;
        this.failed = false;
        this.publish();
        let failed = false;
        const pendingFields = [...this.drafts.entries()];
        for (const [fieldName, draft] of pendingFields) {
          const parsed = parseValue(fieldName, draft.text);
          if (!parsed.valid) {
            failed = true;
            continue;
          }
          if (draft.clear || parsed.clear) await this.scope.unset(fieldName);
          else await this.scope.set(fieldName, parsed.value);
          const current = this.scope.getSnapshot();
          const expectedValue = parsed.clear || draft.clear ? baseValue(current, fieldName) : parsed.value;
          const actualValue = settingsValue(current.value ?? {}, fieldName);
          const stillOverridden = userOverride(current, fieldName);
          if (draft.clear || parsed.clear ? stillOverridden : !valuesEqual(actualValue, expectedValue)) failed = true;
          else this.drafts.delete(fieldName);
        }
        if (this.authorizationCodeDraft.length > 0 && this.api.credentials !== undefined) {
          try {
            const response = await this.api.credentials.set({ ref: AUTHORIZATION_CODE_REF, value: this.authorizationCodeDraft });
            if (response.result.ok) {
              this.authorizationCodeDraft = "";
              await this.refreshCredential();
            } else failed = true;
          } catch (_error) {
            failed = true;
          }
        }
        this.saving = false;
        this.failed = failed;
        this.publish();
      }
    }
    function Field(props) {
      const field = props.state.fields[props.definition.field];
      const disabled = !props.state.writable || props.state.saving;
      const children = [];
      if (props.definition.type === "checkbox") {
        children.push(React.createElement("label", { className: "dsh-email-checkbox", key: "control" }, React.createElement("input", {
          type: "checkbox",
          checked: field.text === "true",
          disabled,
          onChange: (event) => props.edit(props.definition.field, event.target.checked ? "true" : "false")
        }), React.createElement("span", null, props.t(props.definition.label))));
      } else {
        const inputProps = {
          className: `dsh-email-input${field.invalid ? " dsh-email-input-invalid" : ""}`,
          value: field.text,
          disabled,
          onChange: (event) => props.edit(props.definition.field, event.target.value)
        };
        if (props.definition.type === "number") inputProps.inputMode = "numeric";
        if (props.definition.type === "select") {
          children.push(React.createElement("label", { className: "dsh-email-label", htmlFor: props.definition.field, key: "label" }, props.t(props.definition.label)));
          children.push(React.createElement("select", { ...inputProps, id: props.definition.field, key: "control" }, [
            React.createElement("option", { value: "ssl", key: "ssl" }, props.t("ssl")),
            React.createElement("option", { value: "starttls", key: "starttls" }, props.t("starttls")),
            React.createElement("option", { value: "none", key: "none" }, props.t("none"))
          ]));
        } else {
          children.push(React.createElement("label", { className: "dsh-email-label", htmlFor: props.definition.field, key: "label" }, props.t(props.definition.label)));
          children.push(React.createElement("input", { ...inputProps, id: props.definition.field, type: "text", key: "control" }));
        }
      }
      if (field.overridden) {
        children.push(React.createElement("div", { className: "dsh-email-meta", key: "meta" }, React.createElement("span", { className: "dsh-email-badge" }, props.t("overridden")), React.createElement("button", {
          className: "dsh-email-reset",
          type: "button",
          disabled,
          onClick: () => props.resetField(props.definition.field)
        }, props.t("reset"))));
      }
      children.push(React.createElement("p", { className: field.invalid ? "dsh-email-error" : "dsh-email-hint", key: "hint" }, field.invalid ? props.t("invalid") : props.t(props.definition.hint)));
      return React.createElement("div", { className: "dsh-email-field", key: props.definition.field }, children);
    }
    function AuthorizationCodeField(props) {
      const disabled = !props.state.writable || !props.state.authorizationCode.writable || props.state.saving;
      return React.createElement("div", { className: "dsh-email-field" }, [
        React.createElement("div", { className: "dsh-email-meta", key: "head" }, React.createElement("label", { className: "dsh-email-label", htmlFor: "dsh-email-authorization-code" }, props.t("authorizationCode")), React.createElement("span", { className: props.state.authorizationCode.configured ? "dsh-email-badge" : "dsh-email-badge-muted" }, props.t(props.state.authorizationCode.configured ? "authorizationCodeSet" : "authorizationCodeUnset"))),
        React.createElement("input", {
          id: "dsh-email-authorization-code",
          className: "dsh-email-input",
          type: "password",
          autoComplete: "off",
          value: props.state.authorizationCode.text,
          disabled,
          onChange: (event) => props.editSecret(event.target.value),
          key: "control"
        }),
        React.createElement("p", { className: "dsh-email-hint", key: "hint" }, props.t("authorizationCodeHint"))
      ]);
    }
    function EmailCard(props) {
      const state = props.useEmailCard((snapshot) => snapshot);
      const [open, setOpen] = React.useState(false);
      if (!state.available) return null;
      const disabled = !state.dirty || state.invalid || state.saving;
      return React.createElement("li", { className: `dsh-email-card${open ? " dsh-email-card-open" : ""}` }, [
        React.createElement("button", {
          className: "dsh-email-header",
          type: "button",
          "aria-expanded": open,
          "aria-label": `${props.t(open ? "collapse" : "expand")}: ${props.t("title")}`,
          onClick: () => setOpen(!open),
          key: "header"
        }, [
          React.createElement("span", { className: "dsh-email-head", key: "text" }, React.createElement("span", { className: "dsh-email-name" }, props.t("title")), React.createElement("span", { className: "dsh-email-description" }, props.t("description"))),
          state.dirty ? React.createElement("span", { className: "dsh-email-pending", key: "pending" }, props.t("unsaved")) : null,
          React.createElement("span", { className: `dsh-email-chevron${open ? " dsh-email-chevron-open" : ""}`, key: "chevron" }, "⌄")
        ]),
        open ? React.createElement("div", { className: "dsh-email-body", key: "body" }, [
          !state.writable ? React.createElement("p", { className: "dsh-email-hint", key: "readonly" }, props.t("readOnly")) : null,
          ...FIELD_DEFINITIONS.map((definition) => React.createElement(Field, {
            definition,
            edit: props.edit,
            resetField: props.resetField,
            state,
            t: props.t,
            key: definition.field
          })),
          React.createElement(AuthorizationCodeField, { editSecret: props.editSecret, state, t: props.t, key: "authorization-code" }),
          React.createElement("div", { className: "dsh-email-footer", key: "footer" }, [
            state.failed ? React.createElement("p", { className: "dsh-email-footer-error", role: "status", key: "error" }, props.t("saveFailed")) : null,
            React.createElement("button", { className: "dsh-email-button dsh-email-discard", type: "button", disabled: !state.dirty || state.saving, onClick: props.discard, key: "discard" }, props.t("discard")),
            React.createElement("button", { className: "dsh-email-button dsh-email-save", type: "button", disabled, onClick: props.save, key: "save" }, props.t(state.saving ? "saving" : "save"))
          ])
        ]) : null
      ]);
    }
    const inject = [
      "slots",
      "locale",
      "settingsScope",
      "connection",
      "remote"
    ];
    function apply(ctx) {
      installStyles();
      const translation = ctx.locale.bind(SETTINGS_NAMESPACE);
      ctx.effect(() => ctx.locale.register(SETTINGS_NAMESPACE, { en, zh }), "dsh-email-notification: locale");
      const connection = ctx.get("connection");
      const controller = new EmailCardController(ctx.settingsScope.bind({ namespace: SETTINGS_NAMESPACE }), connection.api);
      ctx.effect(() => () => controller.dispose(), "dsh-email-notification: settings card");
      ctx.effect(() => ctx.remote.$on("credentials/reference-updated", (reference) => controller.refreshCredential(reference)), "dsh-email-notification: credential invalidations");
      ctx.slots.inject("settings.plugin.item", function* () {
        yield ctx.slots.register({
          name: "settings.plugin.item",
          key: SETTINGS_NAMESPACE,
          locale: SETTINGS_NAMESPACE,
          inject: () => controller.inject()
        }, (props) => React.createElement(EmailCard, { ...props, t: translation }));
      });
    }
    return { apply, inject };
  }
});
