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

    def _delete_many(self, ids, todo=None):
        todo = todo or self.todo
        url = reverse(
            "todo-task-delete-many",
            kwargs={"flat_pk": todo.flat_share_id, "todo_pk": todo.pk},
        )
        return self.client.post(url, {"ids": ids}, format="json")

    def test_several_tasks_are_deleted_in_one_call(self):
        bread = Task.objects.create(todo=self.todo, content="Bread")
        kept = Task.objects.create(todo=self.todo, content="Rice")

        response = self._delete_many([self.task.pk, bread.pk])

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(list(self.todo.tasks.all()), [kept])

    def test_a_task_already_deleted_does_not_stop_the_others(self):
        gone = Task.objects.create(todo=self.todo, content="Bread")
        gone_id = gone.pk
        gone.delete()

        response = self._delete_many([gone_id, self.task.pk])

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(self.todo.tasks.exists())

    def test_the_tasks_of_another_list_are_never_deleted(self):
        same_flat = Task.objects.create(
            todo=make_todo(self.flat, "Chores"), content="Bins"
        )
        other_flat = Task.objects.create(todo=self.other_todo, content="Theirs")

        self._delete_many([same_flat.pk, other_flat.pk])

        self.assertTrue(Task.objects.filter(pk=same_flat.pk).exists())
        self.assertTrue(Task.objects.filter(pk=other_flat.pk).exists())

    def test_someone_of_another_flat_deletes_nothing(self):
        theirs = Task.objects.create(todo=self.other_todo, content="Theirs")

        response = self._delete_many([theirs.pk], todo=self.other_todo)

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(Task.objects.filter(pk=theirs.pk).exists())

    def test_the_tasks_to_delete_must_be_named(self):
        for ids in ([], None, "all", ["x"]):
            with self.subTest(ids=ids):
                response = self._delete_many(ids)
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertTrue(self.todo.tasks.exists())
