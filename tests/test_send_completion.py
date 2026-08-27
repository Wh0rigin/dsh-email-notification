import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


SCRIPT_DIR = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPT_DIR))

from send_completion import (
    ConfigurationError,
    build_message,
    build_subject,
    load_settings,
    main,
)


class SendCompletionTests(unittest.TestCase):
    def setUp(self):
        self.config = {
            "enabled": True,
            "smtp": {
                "host": "smtp.example.com",
                "port": 465,
                "security": "ssl",
                "username": "sender@example.com",
                "authorizationCode": "secret-code",
            },
            "senderEmail": "sender@example.com",
            "recipients": ["one@example.com", "two@example.com", "one@example.com"],
            "subjectPrefix": "[Test] Done",
            "timeoutSeconds": 10,
        }

    def write_config(self, directory):
        path = Path(directory) / "email.config.json"
        path.write_text(json.dumps(self.config), encoding="utf-8")
        return path

    def test_load_settings_deduplicates_recipients(self):
        with tempfile.TemporaryDirectory() as directory:
            settings = load_settings(self.write_config(directory))

        self.assertEqual(settings.recipients, ("one@example.com", "two@example.com"))
        self.assertEqual(settings.smtp.authorization_code, "secret-code")

    def test_environment_overrides_authorization_code(self):
        with tempfile.TemporaryDirectory() as directory:
            path = self.write_config(directory)
            with patch.dict(os.environ, {"DSH_EMAIL_AUTH_CODE": "environment-code"}, clear=False):
                settings = load_settings(path)

        self.assertEqual(settings.smtp.authorization_code, "environment-code")

    def test_disabled_configuration_does_not_require_smtp_values(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "email.config.json"
            path.write_text(json.dumps({"enabled": False}), encoding="utf-8")
            settings = load_settings(path)

        self.assertFalse(settings.enabled)
        self.assertEqual(settings.recipients, ())

    def test_enabled_configuration_requires_authorization_code(self):
        with tempfile.TemporaryDirectory() as directory:
            self.config["smtp"]["authorizationCode"] = ""
            path = self.write_config(directory)

            with self.assertRaisesRegex(ConfigurationError, "authorizationCode"):
                load_settings(path)

    def test_message_contains_task_metadata_and_summary(self):
        with tempfile.TemporaryDirectory() as directory:
            settings = load_settings(self.write_config(directory))

        message = build_message(
            settings,
            "完成代码修改并通过测试。",
            session_id="session-123",
            task_title="实现邮箱通知",
        )

        self.assertIn("实现邮箱通知", message["Subject"])
        self.assertIn("完成代码修改并通过测试。", message.get_content())
        self.assertNotIn("secret-code", message.as_string())

    def test_subject_removes_newlines(self):
        subject = build_subject("[Test]\nDone", task_title="A\r\nB")

        self.assertEqual(subject, "[Test] Done - A B")

    def test_event_must_be_a_completed_task(self):
        with tempfile.TemporaryDirectory() as directory:
            config_path = self.write_config(directory)
            event_path = Path(directory) / "event.json"
            event_path.write_text(
                json.dumps({
                    "event": "task.failed",
                    "summary": "不应发送。",
                }),
                encoding="utf-8",
            )

            result = main([
                "--config", str(config_path),
                "--event-file", str(event_path),
                "--dry-run",
            ])

        self.assertEqual(result, 2)

    def test_dry_run_uses_event_file_without_sending(self):
        with tempfile.TemporaryDirectory() as directory:
            config_path = self.write_config(directory)
            event_path = Path(directory) / "event.json"
            event_path.write_text(
                json.dumps({
                    "event": "task.completed",
                    "sessionId": "session-456",
                    "taskTitle": "测试任务",
                    "summary": "已完成并验证。",
                }),
                encoding="utf-8",
            )

            with patch("send_completion.send_message") as send_mock:
                result = main([
                    "--config", str(config_path),
                    "--event-file", str(event_path),
                    "--dry-run",
                ])

        self.assertEqual(result, 0)
        send_mock.assert_not_called()


if __name__ == "__main__":
    unittest.main()
