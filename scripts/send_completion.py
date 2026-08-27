#!/usr/bin/env python3
"""Send a DeepSeek task-completion summary through SMTP."""

from __future__ import annotations

import argparse
import json
import os
import smtplib
import ssl
import sys
from dataclasses import dataclass
from email.message import EmailMessage
from email.utils import formatdate, parseaddr
from pathlib import Path
from typing import Any


DEFAULT_CONFIG_PATH = Path("config/email.config.json")
DEFAULT_SUBJECT_PREFIX = "[DeepSeek] Task completed"
MAX_SUMMARY_CHARS = 100_000
VALID_SECURITY_MODES = {"ssl", "starttls", "none"}


class ConfigurationError(ValueError):
    """Raised when the Email mode configuration is invalid."""


@dataclass(frozen=True)
class SmtpSettings:
    host: str
    port: int
    security: str
    username: str
    authorization_code: str


@dataclass(frozen=True)
class EmailSettings:
    enabled: bool
    smtp: SmtpSettings
    sender_email: str
    recipients: tuple[str, ...]
    subject_prefix: str
    timeout_seconds: float


def _env_value(name: str, fallback: Any) -> Any:
    value = os.getenv(name)
    return fallback if value is None else value


def _env_bool(name: str, fallback: bool) -> bool:
    value = os.getenv(name)
    if value is None:
        return fallback
    normalized = value.strip().lower()
    if normalized in {"1", "true", "yes", "on"}:
        return True
    if normalized in {"0", "false", "no", "off"}:
        return False
    raise ConfigurationError(f"{name} must be true or false")


def _env_int(name: str, fallback: int) -> int:
    value = os.getenv(name)
    if value is None:
        return fallback
    try:
        return int(value)
    except ValueError as error:
        raise ConfigurationError(f"{name} must be an integer") from error


def _env_float(name: str, fallback: float) -> float:
    value = os.getenv(name)
    if value is None:
        return fallback
    try:
        return float(value)
    except ValueError as error:
        raise ConfigurationError(f"{name} must be a number") from error


def _config_int(label: str, value: Any, fallback: int) -> int:
    if value is None:
        return fallback
    if isinstance(value, bool):
        raise ConfigurationError(f"{label} must be an integer")
    try:
        return int(value)
    except (TypeError, ValueError) as error:
        raise ConfigurationError(f"{label} must be an integer") from error


def _config_float(label: str, value: Any, fallback: float) -> float:
    if value is None:
        return fallback
    if isinstance(value, bool):
        raise ConfigurationError(f"{label} must be a number")
    try:
        return float(value)
    except (TypeError, ValueError) as error:
        raise ConfigurationError(f"{label} must be a number") from error


def _read_config(path: Path) -> dict[str, Any]:
    if not path.exists():
        raise ConfigurationError(
            f"configuration file not found: {path}. Copy config/email.config.example.json "
            "to config/email.config.json and fill in the SMTP settings."
        )
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as error:
        raise ConfigurationError(f"invalid JSON in configuration file: {path}") from error
    if not isinstance(data, dict):
        raise ConfigurationError("configuration root must be a JSON object")
    return data


def _parse_recipients(value: Any, allow_empty: bool = False) -> tuple[str, ...]:
    if isinstance(value, str):
        raw_recipients = value.split(",")
    elif isinstance(value, list):
        raw_recipients = value
    else:
        raise ConfigurationError("recipients must be an email string or array")

    recipients: list[str] = []
    for raw_recipient in raw_recipients:
        if not isinstance(raw_recipient, str):
            raise ConfigurationError("each recipient must be a string")
        recipient = raw_recipient.strip()
        if not recipient and allow_empty:
            continue
        address = parseaddr(recipient)[1]
        if not address or "@" not in address or address.startswith("@") or address.endswith("@"):
            raise ConfigurationError(f"invalid recipient email: {recipient}")
        recipients.append(address)
    if not recipients and not allow_empty:
        raise ConfigurationError("at least one recipient email is required")
    return tuple(dict.fromkeys(recipients))


def _validate_email_address(label: str, value: str) -> str:
    address = parseaddr(value)[1]
    if not address or "@" not in address or address.startswith("@") or address.endswith("@"):
        raise ConfigurationError(f"invalid {label} email: {value}")
    return address


def load_settings(config_path: Path) -> EmailSettings:
    data = _read_config(config_path)
    smtp_data = data.get("smtp", {})
    if not isinstance(smtp_data, dict):
        raise ConfigurationError("smtp must be a JSON object")

    configured_enabled = data.get("enabled", False)
    if not isinstance(configured_enabled, bool):
        raise ConfigurationError("enabled must be true or false")
    enabled = _env_bool("DSH_EMAIL_ENABLED", configured_enabled)
    smtp_host = str(_env_value("DSH_EMAIL_SMTP_HOST", smtp_data.get("host", ""))).strip()
    smtp_port = _env_int(
        "DSH_EMAIL_SMTP_PORT",
        _config_int("smtp.port", smtp_data.get("port"), 465),
    )
    security = str(
        _env_value("DSH_EMAIL_SMTP_SECURITY", smtp_data.get("security", "ssl"))
    ).strip().lower()
    username = str(
        _env_value("DSH_EMAIL_SMTP_USERNAME", smtp_data.get("username", ""))
    ).strip()
    authorization_code = str(
        _env_value(
            "DSH_EMAIL_AUTH_CODE",
            smtp_data.get("authorizationCode", ""),
        )
    )
    sender_email = str(
        _env_value("DSH_EMAIL_SENDER", data.get("senderEmail", username))
    ).strip()
    recipients_value = _env_value(
        "DSH_EMAIL_RECIPIENTS",
        data.get("recipients", []),
    )
    recipients = _parse_recipients(recipients_value, allow_empty=not enabled)
    subject_prefix = str(
        _env_value("DSH_EMAIL_SUBJECT_PREFIX", data.get("subjectPrefix", DEFAULT_SUBJECT_PREFIX))
    ).strip()
    timeout_seconds = _env_float(
        "DSH_EMAIL_TIMEOUT_SECONDS",
        _config_float("timeoutSeconds", data.get("timeoutSeconds"), 30),
    )

    if enabled:
        if not smtp_host:
            raise ConfigurationError("smtp.host is required when Email mode is enabled")
        if not 1 <= smtp_port <= 65535:
            raise ConfigurationError("smtp.port must be between 1 and 65535")
        if security not in VALID_SECURITY_MODES:
            raise ConfigurationError("smtp.security must be ssl, starttls, or none")
        if not username:
            raise ConfigurationError("smtp.username is required when Email mode is enabled")
        if not authorization_code:
            raise ConfigurationError(
                "smtp.authorizationCode or DSH_EMAIL_AUTH_CODE is required when Email mode is enabled"
            )
        if not sender_email:
            raise ConfigurationError("senderEmail is required when Email mode is enabled")
        sender_email = _validate_email_address("sender", sender_email)
        if not subject_prefix:
            raise ConfigurationError("subjectPrefix cannot be empty")
        if not 0 < timeout_seconds <= 300:
            raise ConfigurationError("timeoutSeconds must be greater than 0 and at most 300")

    return EmailSettings(
        enabled=enabled,
        smtp=SmtpSettings(
            host=smtp_host,
            port=smtp_port,
            security=security,
            username=username,
            authorization_code=authorization_code,
        ),
        sender_email=sender_email,
        recipients=recipients,
        subject_prefix=subject_prefix or DEFAULT_SUBJECT_PREFIX,
        timeout_seconds=timeout_seconds,
    )


def _single_line(value: str) -> str:
    return " ".join(value.replace("\r", " ").replace("\n", " ").split())


def build_subject(
    subject_prefix: str,
    session_id: str | None = None,
    task_title: str | None = None,
) -> str:
    parts = [_single_line(subject_prefix)]
    if task_title:
        parts.append(_single_line(task_title))
    if session_id:
        parts.append(f"(session {_single_line(session_id)})")
    subject = " - ".join(part for part in parts if part)
    return subject[:200]


def _limit_summary(summary: str) -> str:
    if len(summary) <= MAX_SUMMARY_CHARS:
        return summary
    omitted = len(summary) - MAX_SUMMARY_CHARS
    return f"{summary[:MAX_SUMMARY_CHARS]}\n\n[Summary truncated: {omitted} characters omitted.]"


def build_message(
    settings: EmailSettings,
    summary: str,
    session_id: str | None = None,
    task_title: str | None = None,
    subject: str | None = None,
) -> EmailMessage:
    clean_summary = summary.strip()
    if not clean_summary:
        raise ConfigurationError("completion summary cannot be empty")
    message = EmailMessage()
    message["From"] = settings.sender_email
    message["To"] = ", ".join(settings.recipients)
    message["Subject"] = (
        _single_line(subject)[:200]
        if subject
        else build_subject(
            settings.subject_prefix,
            session_id=session_id,
            task_title=task_title,
        )
    )
    message["Date"] = formatdate(localtime=True)
    metadata = ["DeepSeek 任务完成通知"]
    if session_id:
        metadata.append(f"会话：{_single_line(session_id)}")
    if task_title:
        metadata.append(f"任务：{_single_line(task_title)}")
    body = "\n".join(metadata) + "\n\n" + _limit_summary(clean_summary)
    message.set_content(body)
    return message


def send_message(settings: EmailSettings, message: EmailMessage) -> None:
    if settings.smtp.security == "ssl":
        client: smtplib.SMTP = smtplib.SMTP_SSL(
            settings.smtp.host,
            settings.smtp.port,
            timeout=settings.timeout_seconds,
        )
    else:
        client = smtplib.SMTP(
            settings.smtp.host,
            settings.smtp.port,
            timeout=settings.timeout_seconds,
        )
    with client:
        if settings.smtp.security == "starttls":
            client.starttls(context=ssl.create_default_context())
        client.login(settings.smtp.username, settings.smtp.authorization_code)
        client.send_message(message)


def _load_event(path: Path) -> dict[str, Any]:
    try:
        event = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError as error:
        raise ConfigurationError(f"event file not found: {path}") from error
    except json.JSONDecodeError as error:
        raise ConfigurationError(f"invalid JSON in event file: {path}") from error
    if not isinstance(event, dict):
        raise ConfigurationError("event file root must be a JSON object")
    event_type = event.get("event")
    if event_type is not None and event_type != "task.completed":
        raise ConfigurationError("event file must describe a task.completed event")
    status = event.get("status")
    if status is not None and status != "completed":
        raise ConfigurationError("completion email requires event status completed")
    return event


def _read_summary(args: argparse.Namespace, event: dict[str, Any] | None) -> str:
    if args.summary is not None:
        return args.summary
    if args.summary_file is not None:
        try:
            return args.summary_file.read_text(encoding="utf-8")
        except OSError as error:
            raise ConfigurationError(f"cannot read summary file: {args.summary_file}") from error
    if event is not None:
        summary = event.get("summary", event.get("completionSummary"))
        if not isinstance(summary, str):
            raise ConfigurationError("event file must contain a string summary")
        return summary
    if not sys.stdin.isatty():
        return sys.stdin.read()
    raise ConfigurationError("provide --summary, --summary-file, --event-file, or pipe a summary on stdin")


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--config",
        type=Path,
        default=Path(os.getenv("DSH_EMAIL_CONFIG", DEFAULT_CONFIG_PATH)),
        help="path to email.config.json",
    )
    summary_group = parser.add_mutually_exclusive_group()
    summary_group.add_argument("--summary", help="completion summary text")
    summary_group.add_argument("--summary-file", type=Path, help="UTF-8 file containing the summary")
    summary_group.add_argument("--event-file", type=Path, help="JSON task.completed event")
    parser.add_argument("--session-id", help="session identifier included in the email")
    parser.add_argument("--task-title", help="task title included in the email")
    parser.add_argument("--subject", help="override the generated subject")
    parser.add_argument("--dry-run", action="store_true", help="validate and print the message without sending")
    return parser


def main(argv: list[str] | None = None) -> int:
    args = _build_parser().parse_args(argv)
    try:
        event = _load_event(args.event_file) if args.event_file is not None else None
        settings = load_settings(args.config)
        summary = _read_summary(args, event)
        session_id = args.session_id or (event or {}).get("sessionId")
        task_title = args.task_title or (event or {}).get("taskTitle")
        message = build_message(
            settings,
            summary,
            session_id=session_id if isinstance(session_id, str) else None,
            task_title=task_title if isinstance(task_title, str) else None,
            subject=args.subject,
        )
        if not settings.enabled:
            print("Email mode is disabled; no message sent.")
            return 0
        if args.dry_run:
            print(json.dumps({
                "enabled": settings.enabled,
                "smtpHost": settings.smtp.host,
                "smtpPort": settings.smtp.port,
                "security": settings.smtp.security,
                "recipients": settings.recipients,
                "subject": message["Subject"],
                "body": message.get_content(),
            }, ensure_ascii=False, indent=2))
            return 0
        send_message(settings, message)
        print(f"Completion email sent to {', '.join(settings.recipients)}.")
        return 0
    except (ConfigurationError, OSError, smtplib.SMTPException) as error:
        print(f"dsh-email-notification: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
