"""The settings are read from the environment: each case loads them in a new process."""

import os
import subprocess
import sys

from django.conf import settings
from django.test import SimpleTestCase

PRINT_SETTINGS = """
import django
from django.conf import settings
django.setup()
print(repr(settings.DEBUG))
print(settings.ALLOWED_HOSTS)
print(settings.CORS_ALLOWED_ORIGINS)
print(getattr(settings, "SECURE_SSL_REDIRECT", False))
"""


def run_python(arguments, **environment):
    return subprocess.run(
        [sys.executable, *arguments],
        cwd=settings.BASE_DIR,
        env={
            **os.environ,
            "DJANGO_SETTINGS_MODULE": "gobiloc.settings",
            **environment,
        },
        capture_output=True,
        text=True,
        check=False,
    )


def load_settings(**environment):
    result = run_python(["-c", PRINT_SETTINGS], **environment)
    assert result.returncode == 0, result.stderr
    return result.stdout.splitlines()


class SettingsFromEnvironmentTest(SimpleTestCase):
    def test_debug_false_turns_debug_off_and_https_on(self):
        debug, _, _, ssl_redirect = load_settings(DEBUG="False")

        self.assertEqual(debug, "False")
        self.assertEqual(ssl_redirect, "True")

    def test_debug_true_turns_debug_on_and_https_off(self):
        debug, _, _, ssl_redirect = load_settings(DEBUG="True")

        self.assertEqual(debug, "True")
        self.assertEqual(ssl_redirect, "False")

    def test_hosts_and_origins_come_from_the_environment(self):
        _, hosts, origins, _ = load_settings(
            ALLOWED_HOSTS="api.example.org, example.org",
            CORS_ALLOWED_ORIGINS="https://example.org",
        )

        self.assertEqual(hosts, "['api.example.org', 'example.org']")
        self.assertEqual(origins, "['https://example.org']")

    def test_deploy_check_reports_no_warning_when_debug_is_off(self):
        result = run_python(
            ["manage.py", "check", "--deploy", "--fail-level", "WARNING"],
            DEBUG="False",
            SECRET_KEY="k" * 25 + "0123456789abcdefghijklmnopqrstuvwxyz",
            ALLOWED_HOSTS="api.example.org",
        )

        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)


PRINT_DATABASE_OPTIONS = """
import django
from django.conf import settings
django.setup()
print(settings.DATABASES["default"].get("OPTIONS", {}))
"""


class DatabaseSslModeTest(SimpleTestCase):
    def options(self, **environment):
        result = run_python(["-c", PRINT_DATABASE_OPTIONS], **environment)
        self.assertEqual(result.returncode, 0, result.stderr)
        return result.stdout.strip()

    def test_no_ssl_mode_leaves_the_choice_to_the_driver(self):
        self.assertEqual(self.options(DB_SSLMODE=""), "{}")

    def test_ssl_mode_is_passed_to_the_driver(self):
        self.assertEqual(self.options(DB_SSLMODE="require"), "{'sslmode': 'require'}")
