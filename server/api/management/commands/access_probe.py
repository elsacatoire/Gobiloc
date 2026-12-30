"""Replay authorization probes on the routes under /flat/<id>/.

    python manage.py access_probe

Two flats are created, with one user each. The user of the second flat then
sends GET, POST, PATCH and DELETE to every route of the first flat. A route
that answers anything but 401, 403 or 404 is OPEN.

Everything happens in one database transaction that is always rolled back:
nothing is left behind (only id sequences move forward). The command exits
with code 1 when a route is OPEN, and with code 2 when the probe itself is
broken.
"""

import logging
import uuid
from datetime import UTC, datetime

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.test.utils import override_settings
from django.urls import URLPattern, URLResolver, get_resolver, reverse
from rest_framework.test import APIClient

from api.management.debug_guard import require_debug
from api.models import (
    Budget,
    Document,
    Expense,
    FlatShare,
    Invitation,
    Repayment,
    Task,
    Todo,
    User,
)

METHODS = ("GET", "POST", "PATCH", "DELETE")
BLOCKED = {401, 403, 404}
NOT_ALLOWED = 405
PROBE_HOST = "testserver"


def named_patterns(resolver=None):
    """Yield every named URL pattern of the project."""
    for entry in (resolver or get_resolver()).url_patterns:
        if isinstance(entry, URLResolver):
            yield from named_patterns(entry)
        elif isinstance(entry, URLPattern) and entry.name:
            yield entry


def view_model(pattern):
    """Model served by the viewset behind a pattern, or None."""
    view_class = getattr(pattern.callback, "cls", None)
    serializer = getattr(view_class, "serializer_class", None)
    return getattr(getattr(serializer, "Meta", None), "model", None)


class Command(BaseCommand):
    help = "List the routes under /flat/<id>/ that a non-member can read or change."

    def handle(self, *args, **options):
        require_debug("access_probe")

        hosts = [*settings.ALLOWED_HOSTS, PROBE_HOST]
        # Django logs each refused request: expected here, so kept out of the way.
        request_log = logging.getLogger("django.request")
        log_level = request_log.level
        request_log.setLevel(logging.CRITICAL)
        try:
            with override_settings(ALLOWED_HOSTS=hosts), transaction.atomic():
                try:
                    rows, skipped = self.probe()
                finally:
                    transaction.set_rollback(True)
        finally:
            request_log.setLevel(log_level)

        self.print_table(rows)
        for name, reason in skipped:
            self.stdout.write(self.style.WARNING(f"Not probed: {name} ({reason})"))

        open_rows = [row for row in rows if row[3] == "OPEN"]
        if open_rows or skipped:
            raise CommandError(
                f"{len(open_rows)} probe(s) OPEN, {len(skipped)} route(s) not probed.",
                returncode=1,
            )
        self.stdout.write(self.style.SUCCESS("Every probe was blocked."))

    def probe(self):
        suffix = uuid.uuid4().hex[:12]
        flat = FlatShare.objects.create(name=f"probe-target-{suffix}")
        other_flat = FlatShare.objects.create(name=f"probe-other-{suffix}")
        member = User.objects.create_user(
            username=f"probe-member-{suffix}",
            email=f"probe-member-{suffix}@probe.test",
            flat_share=flat,
        )
        outsider = User.objects.create_user(
            username=f"probe-outsider-{suffix}",
            email=f"probe-outsider-{suffix}@probe.test",
            flat_share=other_flat,
        )
        todo = Todo.objects.create(flat_share=flat, name="probe")
        task = Task.objects.create(todo=todo, content="probe")
        budget = Budget.objects.create(flat_share=flat, name="probe")
        date = datetime(2026, 1, 1, tzinfo=UTC)
        expense = Expense.objects.create(
            budget=budget, description="probe", amount="1.00", user=member, date=date
        )
        repayment = Repayment.objects.create(
            budget=budget, payer=member, receiver=outsider, amount="1.00", date=date
        )
        invitation = Invitation.objects.create(
            invited_by=member, flat_share=flat, code=suffix
        )

        document = Document.objects.create(
            flat_share=flat,
            title="probe",
            url="https://probe.test/document",
            added_by=member,
        )

        # What `pk` means depends on the model the route serves.
        details = {
            FlatShare: flat.pk,
            Todo: todo.pk,
            Task: task.pk,
            Budget: budget.pk,
            Expense: expense.pk,
            Repayment: repayment.pk,
            Invitation: invitation.pk,
            Document: document.pk,
        }
        parents = {"flat_pk": flat.pk, "todo_pk": todo.pk, "budget_pk": budget.pk}
        # A valid body, so that only the access check can refuse the request.
        bodies = {
            FlatShare: {"name": "probe-changed"},
            Todo: {"name": "probe-changed"},
            Task: {"todo": todo.pk, "content": "probe-changed"},
            Budget: {"name": "probe-changed", "flat_share": flat.pk},
            Expense: {
                "budget": budget.pk,
                "description": "probe-changed",
                "amount": "2.00",
                "user": member.pk,
                "date": date.isoformat(),
            },
            Repayment: {
                "payer": member.pk,
                "receiver": outsider.pk,
                "amount": "2.00",
                "date": date.isoformat(),
            },
            Invitation: {},
            Document: {"title": "probe-changed", "url": "https://probe.test/changed"},
        }

        routes, skipped = [], []
        for pattern in named_patterns():
            params = set(pattern.pattern.regex.groupindex)
            model = view_model(pattern)
            under_flat = "flat_pk" in params or (model is FlatShare and "pk" in params)
            if not under_flat:
                continue
            kwargs = {}
            for param in sorted(params):
                if param in parents:
                    kwargs[param] = parents[param]
                elif param == "pk" and model in details:
                    kwargs[param] = details[model]
            if set(kwargs) != params:
                missing = ", ".join(sorted(params - set(kwargs)))
                skipped.append((pattern.name, f"no test value for {missing}"))
                continue
            url = reverse(pattern.name, kwargs=kwargs)
            routes.append((url, bodies.get(model, {"name": "probe-changed"})))
        routes.sort()

        if not routes:
            raise CommandError("No route under /flat/<id>/ was found.", returncode=2)

        member_client = self.client_for(member)
        outsider_client = self.client_for(outsider)

        # Without this, a broken setup would show every route as blocked.
        reached = [self.send(member_client, "GET", url, {}) for url, _ in routes]
        if not any(status < 400 for status in reached):
            raise CommandError(
                "The member of the flat cannot read any of its routes: the probe "
                "setup is broken, its verdicts would mean nothing.",
                returncode=2,
            )

        rows = []
        for url, body in routes:
            for method in METHODS:
                status = self.send(outsider_client, method, url, body)
                rows.append((url, method, status, self.verdict(status)))
        return rows, skipped

    @staticmethod
    def client_for(user):
        client = APIClient()
        # A view that crashes is a 500 in the table, not the end of the probe.
        client.raise_request_exception = False
        client.force_authenticate(user=user)
        return client

    @staticmethod
    def send(client, method, url, body):
        """Send one request, then undo what it changed."""
        savepoint = transaction.savepoint()
        try:
            call = getattr(client, method.lower())
            if method in ("POST", "PATCH"):
                response = call(url, body, format="json")
            else:
                response = call(url)
            return response.status_code
        finally:
            transaction.savepoint_rollback(savepoint)

    @staticmethod
    def verdict(status):
        if status in BLOCKED:
            return "blocked"
        if status == NOT_ALLOWED:
            return "n/a"
        return "OPEN"

    def print_table(self, rows):
        width = max([len(row[0]) for row in rows] + [len("route")])
        self.stdout.write(f"{'route':<{width}}  method  status  verdict")
        self.stdout.write(f"{'-' * width}  ------  ------  -------")
        for url, method, status, verdict in rows:
            line = f"{url:<{width}}  {method:<6}  {status:<6}  {verdict}"
            if verdict == "OPEN":
                line = self.style.ERROR(line)
            self.stdout.write(line)
