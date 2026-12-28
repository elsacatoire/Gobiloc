from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import Task
from api.tests.helpers import make_flat, make_todo, make_user


class TaskRulesTest(APITestCase):
    def setUp(self):
        self.flat = make_flat("Flat A")
        self.other_flat = make_flat("Flat B")
        self.member = make_user("member", self.flat)

        self.todo = make_todo(self.flat, "Groceries")
        self.task = Task.objects.create(todo=self.todo, content="Milk")
        self.other_todo = make_todo(self.other_flat, "Theirs")

        self.client.force_authenticate(user=self.member)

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
