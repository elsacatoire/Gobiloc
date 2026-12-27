"""Guard shared by the development-only management commands."""

from django.conf import settings
from django.core.management.base import CommandError

FALSE_VALUES = {"", "0", "false", "no", "off", "none"}


def debug_enabled() -> bool:
    """Tell whether DEBUG is on.

    `settings.DEBUG` is a boolean. A text value is still read by its content,
    in case a settings module sets it without a cast: "False" is a non-empty
    string, which Python sees as true.
    """
    value = settings.DEBUG
    if isinstance(value, str):
        return value.strip().lower() not in FALSE_VALUES
    return bool(value)


def require_debug(command: str) -> None:
    """Stop a development-only command when DEBUG is off."""
    if not debug_enabled():
        raise CommandError(
            f"{command} is a development command: it refuses to run when DEBUG is off.",
            returncode=2,
        )
