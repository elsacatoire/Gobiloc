"""Every error of the API has one shape, `{code, detail, errors[]}`, and a known code."""

import json
import re
import tempfile
from io import StringIO
from pathlib import Path
from unittest import mock

from django.conf import settings
from django.core.cache import cache
from django.core.management import call_command
from django.test import SimpleTestCase, override_settings
from django.urls import reverse
from rest_framework import exceptions, status
from rest_framework.test import APITestCase

from api.errors import CODES, ErrorCode, exception_handler
from api.management.commands import export_error_codes
from api.management.commands.export_error_codes import (
    ERROR_CODES_FILE,
    exported_codes,
)
from api.models import Budget, FlatShare, Task, Todo, User
from api.tests.helpers import field_codes

PASSWORD = "a-Long-enough-passphrase-42"
API_DOC = Path(settings.BASE_DIR).parent / "docs" / "api.md"


class ErrorShapeTest(APITestCase):
    def setUp(self):
        self.flat = FlatShare.objects.create(name="Flat")
        self.other_flat = FlatShare.objects.create(name="Other flat")
        self.user = User.objects.create_user(
            username="carol",
            email="carol@test.com",
            password=PASSWORD,
            flat_share=self.flat,
        )
        self.loner = User.objects.create_user(
            username="dave", email="dave@test.com", password=PASSWORD
        )
        self.todo_list = reverse("flat-todo-list", kwargs={"flat_pk": self.flat.pk})

    def assert_error(self, response, status_code, code, errors=()):
        """The status, the exact keys of the shape, and the codes."""
        self.assertEqual(response.status_code, status_code)
        body = response.json()
        self.assertEqual(sorted(body), ["code", "detail", "errors"])
        self.assertEqual(body["code"], code)
        self.assertIsInstance(body["detail"], str)
        self.assertTrue(body["detail"])
        for error in body["errors"]:
            self.assertEqual(sorted(error), ["code", "detail", "field"])
            self.assertIsInstance(error["detail"], str)
            self.assertIn(error["code"], CODES)
        self.assertEqual(
            [(error["field"], error["code"]) for error in body["errors"]],
            list(errors),
        )
        self.assertIn(body["code"], CODES)

    # --- Validation ---

    def test_serializer_field_errors(self):
        self.client.force_authenticate(self.user)

        response = self.client.post(self.todo_list, {"name": ""}, format="json")

        self.assert_error(
            response,
            status.HTTP_400_BAD_REQUEST,
            "validation_error",
            [("name", "blank")],
        )
        self.assertEqual(response.json()["detail"], "Invalid input.")

    def test_one_entry_per_field_and_per_reason(self):
        response = self.client.post(
            reverse("user-list"), {"password": "1234"}, format="json"
        )
        self.assert_error(
            response,
            status.HTTP_400_BAD_REQUEST,
            "validation_error",
            [("username", "required"), ("email", "required")],
        )

        response = self.client.post(
            reverse("user-list"),
            {"username": "erin", "email": "erin@test.com", "password": "1234"},
            format="json",
        )
        self.assert_error(
            response,
            status.HTTP_400_BAD_REQUEST,
            "validation_error",
            [
                ("password", "password_too_short"),
                ("password", "password_too_common"),
                ("password", "password_entirely_numeric"),
            ],
        )

    def test_taken_email_and_username_are_conflicts_with_their_own_codes(self):
        response = self.client.post(
            reverse("user-list"),
            {"username": "carol", "email": "Carol@test.com", "password": PASSWORD},
            format="json",
        )

        self.assert_error(
            response,
            status.HTTP_409_CONFLICT,
            "validation_error",
            [("username", "username_taken"), ("email", "email_taken")],
        )

    def test_error_raised_by_a_view_has_no_field(self):
        self.client.force_authenticate(self.user)

        response = self.client.post(
            reverse("flat-list"), {"name": "Second"}, format="json"
        )

        self.assert_error(
            response,
            status.HTTP_400_BAD_REQUEST,
            "validation_error",
            [(None, "already_in_flat")],
        )
        self.assertEqual(FlatShare.objects.count(), 2)

    def test_empty_patch(self):
        self.client.force_authenticate(self.user)
        todo = Todo.objects.create(name="Chores", flat_share=self.flat)
        task = Task.objects.create(todo=todo, content="Dishes")
        url = reverse(
            "todo-task-detail",
            kwargs={"flat_pk": self.flat.pk, "todo_pk": todo.pk, "pk": task.pk},
        )

        response = self.client.patch(url, {}, format="json")

        self.assert_error(
            response,
            status.HTTP_400_BAD_REQUEST,
            "validation_error",
            [(None, "empty_body")],
        )

    def test_malformed_json(self):
        self.client.force_authenticate(self.user)

        response = self.client.post(
            self.todo_list, "{not json", content_type="application/json"
        )

        self.assert_error(response, status.HTTP_400_BAD_REQUEST, "parse_error")

    def test_unsupported_media_type(self):
        self.client.force_authenticate(self.user)

        response = self.client.post(self.todo_list, "name", content_type="text/plain")

        self.assert_error(
            response, status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "unsupported_media_type"
        )

    # --- Authentication ---

    def test_no_token(self):
        response = self.client.get(self.todo_list)

        self.assert_error(response, status.HTTP_401_UNAUTHORIZED, "not_authenticated")
        self.assertIn("WWW-Authenticate", response.headers)

    def test_invalid_access_token(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer not-a-token")

        response = self.client.get(self.todo_list)

        self.assert_error(response, status.HTTP_401_UNAUTHORIZED, "token_not_valid")

    def test_malformed_authorization_header_falls_back_to_the_generic_code(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer one two")

        response = self.client.get(self.todo_list)

        self.assert_error(
            response, status.HTTP_401_UNAUTHORIZED, "authentication_failed"
        )

    def test_wrong_credentials(self):
        response = self.client.post(
            reverse("token_obtain_pair"),
            {"email": "carol@test.com", "password": "wrong"},
            format="json",
        )

        self.assert_error(response, status.HTTP_401_UNAUTHORIZED, "no_active_account")

    def test_login_without_a_password(self):
        response = self.client.post(
            reverse("token_obtain_pair"), {"email": "carol@test.com"}, format="json"
        )

        self.assert_error(
            response,
            status.HTTP_400_BAD_REQUEST,
            "validation_error",
            [("password", "required")],
        )

    def test_invalid_refresh_token(self):
        for name in ("token_refresh", "token_logout"):
            with self.subTest(route=name):
                response = self.client.post(
                    reverse(name), {"refresh": "not-a-token"}, format="json"
                )

                self.assert_error(
                    response, status.HTTP_401_UNAUTHORIZED, "token_not_valid"
                )

    # --- Permission and not found ---

    def test_member_of_another_flat(self):
        self.client.force_authenticate(self.user)

        response = self.client.get(
            reverse("flat-todo-list", kwargs={"flat_pk": self.other_flat.pk})
        )

        self.assert_error(response, status.HTTP_403_FORBIDDEN, "not_flat_member")

    def test_unknown_flat(self):
        self.client.force_authenticate(self.user)

        response = self.client.get(reverse("flat-todo-list", kwargs={"flat_pk": 999}))

        self.assert_error(response, status.HTTP_404_NOT_FOUND, "flat_not_found")

    def test_unknown_object_and_unknown_parent(self):
        self.client.force_authenticate(self.user)
        other_budget = Budget.objects.create(name="B", flat_share=self.other_flat)
        urls = [
            reverse("flat-todo-detail", kwargs={"flat_pk": self.flat.pk, "pk": 999}),
            reverse(
                "budget-expense-detail",
                kwargs={
                    "flat_pk": self.flat.pk,
                    "budget_pk": other_budget.pk,
                    "pk": 1,
                },
            ),
        ]

        for url in urls:
            with self.subTest(url=url):
                self.assert_error(
                    self.client.delete(url), status.HTTP_404_NOT_FOUND, "not_found"
                )

    def test_unknown_route_of_the_api(self):
        response = self.client.get("/api/v1/nothing-here/")

        self.assert_error(response, status.HTTP_404_NOT_FOUND, "not_found")

    def test_unknown_page_outside_the_api_is_not_json(self):
        response = self.client.get("/nothing-here/")

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertNotIn("application/json", response.headers["Content-Type"])

    def test_method_not_allowed(self):
        self.client.force_authenticate(self.user)

        response = self.client.put(self.todo_list, {"name": "x"}, format="json")

        self.assert_error(
            response, status.HTTP_405_METHOD_NOT_ALLOWED, "method_not_allowed"
        )

    # --- Throttling and server errors ---

    @override_settings(
        THROTTLE_RATES={**dict.fromkeys(settings.THROTTLE_RATES), "login_ip": "1/min"}
    )
    def test_throttled(self):
        cache.clear()
        self.addCleanup(cache.clear)
        url = reverse("token_obtain_pair")
        body = {"email": "carol@test.com", "password": PASSWORD}
        self.client.post(url, body, format="json")

        response = self.client.post(url, body, format="json")

        self.assert_error(response, status.HTTP_429_TOO_MANY_REQUESTS, "throttled")
        self.assertIn("Retry-After", response.headers)

    def test_unhandled_exception(self):
        self.client.raise_request_exception = False
        self.client.force_authenticate(self.loner)

        with self.settings(DEBUG=False), self.assertLogs("django.request", "ERROR"):
            # accept-invite reads `request.data.get`: a JSON list has no `get`.
            response = self.client.post(
                reverse("accept-invite-list"), [], format="json"
            )

        self.assert_error(
            response, status.HTTP_500_INTERNAL_SERVER_ERROR, "server_error"
        )


class ErrorCodeListTest(SimpleTestCase):
    def test_codes_are_lower_snake_case(self):
        for code in CODES:
            self.assertRegex(code, r"^[a-z]+(_[a-z]+)*$")

    def test_a_code_that_is_not_listed_never_leaves_the_api(self):
        cases = [
            (exceptions.PermissionDenied("No.", code="made_up"), "permission_denied"),
            (exceptions.NotFound("No.", code="made_up"), "not_found"),
            (exceptions.APIException("Boom.", code="made_up"), "server_error"),
        ]
        for exc, expected in cases:
            with self.subTest(exc=type(exc).__name__):
                self.assertEqual(exception_handler(exc, {}).data["code"], expected)

        response = exception_handler(
            exceptions.ValidationError({"name": ["Bad."]}, code="made_up"), {}
        )
        self.assertEqual(
            response.data["errors"],
            [{"field": "name", "code": "invalid", "detail": "Bad."}],
        )

    def test_nested_errors_have_a_dotted_field(self):
        response = exception_handler(
            exceptions.ValidationError(
                {"items": [{}, {"name": ["Required."]}], "non_field_errors": ["No."]},
                code=ErrorCode.REQUIRED,
            ),
            {},
        )

        self.assertEqual(
            field_codes(response), [("items.1.name", "required"), (None, "required")]
        )

    def test_the_exported_list_is_up_to_date(self):
        # The client tests read this file to check that every code has a text.
        self.assertEqual(
            ERROR_CODES_FILE.read_text(),
            exported_codes(),
            "api/error_codes.json is out of date: run `make -C server error-codes`, "
            "then give the new codes a text in client/api/apiError.ts.",
        )

    def test_the_export_command_writes_the_list(self):
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder) / "error_codes.json"
            with mock.patch.object(export_error_codes, "ERROR_CODES_FILE", target):
                call_command("export_error_codes", stdout=StringIO())

            self.assertEqual(json.loads(target.read_text()), sorted(CODES))

    def test_every_code_is_documented(self):
        documented = set(re.findall(r"`([a-z_]+)`", API_DOC.read_text()))

        self.assertEqual(CODES - documented, set())
