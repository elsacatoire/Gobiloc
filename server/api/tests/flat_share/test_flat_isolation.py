"""A user who is not a member of a flat can neither read nor change its data.

Every route nested under /flat/<id>/ is tried with every method by a member of
another flat and by a user with no flat.
"""

from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import Budget, Expense, Invitation, Repayment, Task, Todo
from api.tests.helpers import make_budget, make_flat, make_todo, make_user


class FlatIsolationTest(APITestCase):
    def setUp(self):
        self.flat = make_flat("Flat A")
        self.other_flat = make_flat("Flat B")

        self.member = make_user("member", self.flat)
        self.outsider = make_user("outsider", self.other_flat)
        self.homeless = make_user("homeless", None)

        self.todo = make_todo(self.flat, "Groceries")
        self.task = Task.objects.create(todo=self.todo, content="Milk")
        self.budget = make_budget(self.flat, "Common")
        # An additional budget without expense: the only kind that can be deleted.
        self.extra_budget = make_budget(self.flat, "Trip")
        self.expense = Expense.objects.create(
            budget=self.budget,
            description="Bread",
            amount="2.50",
            user=self.member,
            date=timezone.now(),
        )
        self.flatmate = make_user("flatmate", self.flat)
        self.repayment = Repayment.objects.create(
            budget=self.budget,
            payer=self.flatmate,
            receiver=self.member,
            amount="1.25",
            date=timezone.now(),
        )

        self.other_todo = make_todo(self.other_flat, "Theirs")
        self.other_budget = make_budget(self.other_flat, "Theirs")

        flat = {"flat_pk": self.flat.pk}
        todo = {**flat, "todo_pk": self.todo.pk}
        budget = {**flat, "budget_pk": self.budget.pk}
        # (method, url, body) for every route nested under /flat/<id>/.
        self.requests = [
            ("get", reverse("flat-todo-list", kwargs=flat), None),
            ("post", reverse("flat-todo-list", kwargs=flat), {"name": "x"}),
            ("get", self._todo_url(), None),
            ("put", self._todo_url(), {"name": "x"}),
            ("patch", self._todo_url(), {"name": "x"}),
            ("delete", self._todo_url(), None),
            ("get", reverse("todo-task-list", kwargs=todo), None),
            ("post", reverse("todo-task-list", kwargs=todo), {"content": "x"}),
            ("get", self._task_url(), None),
            ("put", self._task_url(), {"content": "x"}),
            ("patch", self._task_url(), {"done": True}),
            ("delete", self._task_url(), None),
            ("get", reverse("flat-budget-list", kwargs=flat), None),
            ("post", reverse("flat-budget-list", kwargs=flat), {"name": "x"}),
            ("get", self._budget_url(), None),
            ("put", self._budget_url(), {"name": "x"}),
            ("patch", self._budget_url(), {"name": "x"}),
            ("delete", self._budget_url(self.extra_budget), None),
            (
                "get",
                reverse(
                    "flat-budget-users-with-expenses",
                    kwargs={**flat, "pk": self.budget.pk},
                ),
                None,
            ),
            (
                "post",
                reverse("budget-expense-list", kwargs=budget),
                {
                    "description": "x",
                    "amount": "1.00",
                    "user": self.member.pk,
                    "date": "2026-12-24T10:00:00Z",
                },
            ),
            ("delete", self._expense_url(), None),
            (
                "post",
                reverse("budget-repayment-list", kwargs=budget),
                {
                    "payer": self.flatmate.pk,
                    "receiver": self.member.pk,
                    "amount": "1.00",
                    "date": "2026-12-24T10:00:00Z",
                },
            ),
            (
                "delete",
                reverse(
                    "budget-repayment-detail",
                    kwargs={**budget, "pk": self.repayment.pk},
                ),
                None,
            ),
            ("post", reverse("create-invite-list", kwargs=flat), {}),
        ]

    def _todo_url(self):
        return reverse(
            "flat-todo-detail", kwargs={"flat_pk": self.flat.pk, "pk": self.todo.pk}
        )

    def _task_url(self):
        return reverse(
            "todo-task-detail",
            kwargs={
                "flat_pk": self.flat.pk,
                "todo_pk": self.todo.pk,
                "pk": self.task.pk,
            },
        )

    def _budget_url(self, budget=None):
        return reverse(
            "flat-budget-detail",
            kwargs={"flat_pk": self.flat.pk, "pk": (budget or self.budget).pk},
        )

    def _expense_url(self):
        return reverse(
            "budget-expense-detail",
            kwargs={
                "flat_pk": self.flat.pk,
                "budget_pk": self.budget.pk,
                "pk": self.expense.pk,
            },
        )

    def _counts(self):
        return {
            model.__name__: model.objects.count()
            for model in (Todo, Task, Budget, Expense, Repayment, Invitation)
        }

    def _assert_all_refused(self, user, expected_status):
        self.client.force_authenticate(user=user)
        before = self._counts()

        for method, url, body in self.requests:
            with self.subTest(method=method, url=url):
                response = getattr(self.client, method)(url, body, format="json")
                self.assertEqual(response.status_code, expected_status)

        self.assertEqual(self._counts(), before)
        self.todo.refresh_from_db()
        self.assertEqual(self.todo.name, "Groceries")

    def test_member_of_another_flat_is_refused_everywhere(self):
        self._assert_all_refused(self.outsider, status.HTTP_403_FORBIDDEN)

    def test_user_without_flat_is_refused_everywhere(self):
        self._assert_all_refused(self.homeless, status.HTTP_403_FORBIDDEN)

    def test_anonymous_is_refused_everywhere(self):
        self._assert_all_refused(None, status.HTTP_401_UNAUTHORIZED)

    def test_task_cannot_be_created_in_a_list_of_another_flat_through_the_body(self):
        self.client.force_authenticate(user=self.outsider)
        url = reverse(
            "todo-task-list",
            kwargs={"flat_pk": self.other_flat.pk, "todo_pk": self.other_todo.pk},
        )

        response = self.client.post(
            url, {"content": "x", "todo": self.todo.pk}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["todo"], self.other_todo.pk)
        self.assertEqual(self.todo.tasks.count(), 1)

    def test_budget_cannot_be_created_in_another_flat_through_the_body(self):
        self.client.force_authenticate(user=self.outsider)
        url = reverse("flat-budget-list", kwargs={"flat_pk": self.other_flat.pk})

        response = self.client.post(
            url, {"name": "x", "flat_share": self.flat.pk}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["flat_share"], self.other_flat.pk)
        self.assertEqual(self.flat.budgets.count(), 2)

    def test_expense_cannot_be_created_in_a_budget_of_another_flat_through_the_body(
        self,
    ):
        self.client.force_authenticate(user=self.outsider)
        url = reverse(
            "budget-expense-list",
            kwargs={"flat_pk": self.other_flat.pk, "budget_pk": self.other_budget.pk},
        )

        response = self.client.post(
            url,
            {
                "description": "x",
                "amount": "1.00",
                "user": self.outsider.pk,
                "date": "2026-12-24T10:00:00Z",
                "budget": self.budget.pk,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["budget"], self.other_budget.pk)
        self.assertEqual(self.budget.expenses.count(), 1)

    def test_list_of_another_flat_is_not_reachable_through_the_own_flat_url(self):
        """The parent in the URL must belong to the flat in the URL."""
        self.client.force_authenticate(user=self.outsider)
        url = reverse(
            "todo-task-list",
            kwargs={"flat_pk": self.other_flat.pk, "todo_pk": self.todo.pk},
        )

        self.assertEqual(self.client.get(url).status_code, status.HTTP_404_NOT_FOUND)
        response = self.client.post(url, {"content": "x"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(self.todo.tasks.count(), 1)

    def test_member_can_still_use_every_route(self):
        self.client.force_authenticate(user=self.member)

        # Deletions last, children first, so that each route still has its target.
        kept = [request for request in self.requests if request[0] != "delete"]
        deleted = [request for request in self.requests if request[0] == "delete"]
        order = {"task": 0, "expense": 0, "repayment": 0, "todo": 1, "budget": 1}
        deleted.sort(key=lambda request: order[request[1].rstrip("/").split("/")[-2]])

        for method, url, body in kept + deleted:
            with self.subTest(method=method, url=url):
                response = getattr(self.client, method)(url, body, format="json")
                self.assertLess(response.status_code, 300)
