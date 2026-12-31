from io import StringIO

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings

from api.models import (
    Budget,
    Expense,
    FlatShare,
    Invitation,
    Repayment,
    Task,
    Todo,
    User,
)

MODELS = (FlatShare, User, Todo, Task, Budget, Expense, Repayment, Invitation)


class AccessProbeCommandTest(TestCase):
    def probe(self):
        """Run the probe; return (output, True when it reported an open route)."""
        out = StringIO()
        try:
            call_command("access_probe", stdout=out)
        except CommandError as error:
            self.assertEqual(error.returncode, 1, msg=str(error))
            return out.getvalue(), True
        return out.getvalue(), False

    @override_settings(DEBUG=True)
    def test_leaves_no_data_behind(self):
        # When
        self.probe()

        # Then
        for model in MODELS:
            self.assertEqual(model.objects.count(), 0, msg=model.__name__)

    @override_settings(DEBUG=True)
    def test_probes_each_method_on_the_flat_routes(self):
        # When
        output, _ = self.probe()

        # Then
        for route in (
            "/todo/",
            "/task/",
            "/budget/",
            "/expense/",
            "/repayment/",
            "/create-invite/",
        ):
            self.assertIn(route, output)
        for method in ("GET", "POST", "PATCH", "DELETE"):
            self.assertIn(method, output)

    @override_settings(DEBUG=True)
    def test_reading_another_flat_is_blocked(self):
        # When
        output, _ = self.probe()

        # Then: the reads are checked in get_queryset, whatever the writes do.
        reads = [line for line in output.splitlines() if " GET " in line]
        self.assertTrue(reads)
        for line in reads:
            self.assertNotIn("OPEN", line, msg=line)

    def test_refuses_to_run_when_debug_is_off(self):
        with self.assertRaisesMessage(CommandError, "DEBUG"):
            call_command("access_probe", stdout=StringIO())
