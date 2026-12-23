"""Wait until the database host and port of the settings accept connections.

Usage: python scripts/wait_for_db.py [--probe]
With --probe, try once and exit 0 (listening) or 1 (not listening), silently.
"""

import socket
import sys
import time

from decouple import config

TIMEOUT_SECONDS = 30


def is_listening(host: str, port: int) -> bool:
    try:
        with socket.create_connection((host, port), timeout=1):
            return True
    except OSError:
        return False


def main() -> int:
    host = config("DB_HOST", default="localhost")
    port = config("DB_PORT", default=5432, cast=int)

    if "--probe" in sys.argv:
        return 0 if is_listening(host, port) else 1

    deadline = time.monotonic() + TIMEOUT_SECONDS
    while time.monotonic() < deadline:
        if is_listening(host, port):
            return 0
        time.sleep(0.5)

    print(f"No database listening on {host}:{port} after {TIMEOUT_SECONDS} s.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
