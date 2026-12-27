from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import Budget, Expense, FlatShare, Task, Todo, User
from api.tests.helpers import field_codes


class ExpenseAndTaskRulesTest(APITestCase):
    def setUp(self):
        self.flat = FlatShare.objects.create(name="Flat A")
        self.other_flat = FlatShare.objects.create(name="Flat B")
        self.member = self._user("member", self.flat)
        self.flatmate = self._user("flatmate", self.flat)
        self.outsider = self._user("outsider", self.other_flat)

        self.budget = Budget.objects.create(name="Common", flat_share=self.flat)
        self.todo = Todo.objects.create(name="Groceries", flat_share=self.flat)
        self.task = Task.objects.create(todo=self.todo, content="Milk")
        self.other_todo = Todo.objects.create(name="Theirs", flat_share=self.other_flat)

        self.expense_url = reverse(
            "budget-expense-list",
            kwargs={"flat_pk": self.flat.pk, "budget_pk": self.budget.pk},
        )
        self.client.force_authenticate(user=self.member)

    def _user(self, name, flat):
        user = User.objects.create_user(
            username=name, email=f"{name}@test.com", password="password"
        )
        user.flat_share = flat
        user.save()
        return user

    def _post_expense(self, **fields):
        body = {
            "description": "Bread",
            "amount": "2.50",
            "date": "2026-12-24T10:00:00Z",
            **fields,
        }
        return self.client.post(self.expense_url, body, format="json")

    def test_payer_defaults_to_the_logged_in_user(self):
        response = self._post_expense()

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["user"], self.member.pk)

    def test_payer_can_be_a_flatmate(self):
        response = self._post_expense(user=self.flatmate.pk)

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["user"], self.flatmate.pk)

    def test_payer_from_another_flat_is_refused(self):
        response = self._post_expense(user=self.outsider.pk)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(field_codes(response), [("user", "payer_not_in_flat")])
        self.assertEqual(Expense.objects.count(), 0)

    def test_negative_and_zero_amounts_are_refused(self):
        for amount in ("-500.00", "0", "0.00"):
            with self.subTest(amount=amount):
                response = self._post_expense(amount=amount)

                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(field_codes(response), [("amount", "min_value")])

        self.assertEqual(Expense.objects.count(), 0)

    def test_task_cannot_be_moved_to_another_list(self):
        url = reverse(
            "todo-task-detail",
            kwargs={
                "flat_pk": self.flat.pk,
                "todo_pk": self.todo.pk,
                "pk": self.task.pk,
            },
        )

        response = self.client.patch(
            url, {"todo": self.other_todo.pk, "done": True}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.task.refresh_from_db()
        self.assertEqual(self.task.todo, self.todo)
        self.assertTrue(self.task.done)
