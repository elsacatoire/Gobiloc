"""Write the list of the API error codes to `api/error_codes.json`.

The client cannot read `api/errors.py`. Its tests read this file instead, and
fail when a code has no translation (`client/__test__/apiErrorCodes.test.ts`).
A test of the API fails when the file is out of date.

Run with `make error-codes` after a change to `ErrorCode`.
"""

import json
from pathlib import Path

from django.core.management.base import BaseCommand

from api.errors import CODES

ERROR_CODES_FILE = Path(__file__).resolve().parents[2] / "error_codes.json"


def exported_codes():
    """The content of the file: the codes, sorted, one per line."""
    return json.dumps(sorted(CODES), indent=2) + "\n"


class Command(BaseCommand):
    help = "Write the list of the API error codes to api/error_codes.json."

    def handle(self, *args, **options):
        ERROR_CODES_FILE.write_text(exported_codes())
        self.stdout.write(f"{len(CODES)} codes written to {ERROR_CODES_FILE}")
