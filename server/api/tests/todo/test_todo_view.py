import json

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import Task, Todo
from api.tests.helpers import field_codes, make_flat, make_todo, make_user


class TestTodoViewSet(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.flat_share = make_flat("Test FlatShare")
        cls.user = make_user("testuser", cls.flat_share)

    def setUp(self):
        self.client.force_authenticate(user=self.user)

    def test_get_todos_success(self):
        # Given
        todo1 = make_todo(self.flat_share, "Test Todo 1")
        url = reverse("flat-todo-list", kwargs={"flat_pk": self.flat_share.id})

        # When
        response = self.client.get(url)

        # Then
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["name"], todo1.name)

    def test_get_todos_reads_every_task_in_one_query(self):
        # Given
        url = reverse("flat-todo-list", kwargs={"flat_pk": self.flat_share.id})
        for index in range(3):
            todo = make_todo(self.flat_share, f"Todo {index}")
            Task.objects.create(todo=todo, content="a task")

        # When / Then: the membership, the lists, all their tasks.
        with self.assertNumQueries(3):
            response = self.client.get(url)
        self.assertEqual([len(todo["tasks"]) for todo in response.data], [1, 1, 1])

    def test_a_checked_task_keeps_its_place(self):
        # Given
        todo = make_todo(self.flat_share, "Shopping")
        tasks = [Task.objects.create(todo=todo, content=text) for text in "abc"]
        task_url = reverse(
            "todo-task-detail",
            kwargs={
                "flat_pk": self.flat_share.id,
                "todo_pk": todo.id,
                "pk": tasks[0].id,
            },
        )

        # When
        self.client.patch(task_url, {"done": True}, format="json")
        response = self.client.get(
            reverse("flat-todo-list", kwargs={"flat_pk": self.flat_share.id})
        )

        # Then
        self.assertEqual(
            [task["content"] for task in response.data[0]["tasks"]], ["a", "b", "c"]
        )

    def test_get_todos_flat_has_no_todo(self):
        # Given
        url_empty = reverse("flat-todo-list", kwargs={"flat_pk": self.flat_share.id})

        # When
        response = self.client.get(url_empty)

        # Then
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 0)

    def test_get_todos_of_a_non_existing_flat(self):
        # Given
        url_not_existing_id_flat = reverse("flat-todo-list", kwargs={"flat_pk": 999})

        # When
        response = self.client.get(url_not_existing_id_flat)

        # Then
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(response.data["code"], "flat_not_found")

    # Test a singular To-do
    def test_create_todo_success(self):
        # Given
        data = {"name": "New Todo"}
        pre_existing_todos_nb = Todo.objects.count()

        # When
        url = reverse("flat-todo-list", kwargs={"flat_pk": self.flat_share.id})
        response = self.client.post(url, data, format="json")
        todo = Todo.objects.get(id=response.data["id"])

        # Then
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Todo.objects.count(), pre_existing_todos_nb + 1)
        self.assertEqual(todo.name, "New Todo")

    def test_category_is_one_of_the_list(self):
        url = reverse("flat-todo-list", kwargs={"flat_pk": self.flat_share.id})

        chosen = self.client.post(url, {"name": "Food", "category": "grocery"})
        left_out = self.client.post(url, {"name": "Food"})
        unknown = self.client.post(url, {"name": "Food", "category": "1"})

        self.assertEqual(chosen.status_code, status.HTTP_201_CREATED)
        self.assertEqual(chosen.data["category"], "grocery")
        self.assertEqual(left_out.data["category"], "other")
        self.assertEqual(unknown.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(field_codes(unknown), [("category", "invalid_choice")])

    def test_update_todo_success(self):
        # Given
        todo = make_todo(self.flat_share, "Old Name")
        data = {"name": "Updated Name"}
        url = reverse(
            "flat-todo-detail", kwargs={"flat_pk": self.flat_share.id, "pk": todo.id}
        )

        # When
        response = self.client.patch(
            url, data=json.dumps(data), content_type="application/json"
        )

        # Then
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(Todo.objects.get(id=todo.id).name, "Updated Name")

    def test_delete_todo_success(self):
        # Given
        todo = make_todo(self.flat_share, "Test Todo to delete")
        url = reverse(
            "flat-todo-detail", kwargs={"flat_pk": self.flat_share.id, "pk": todo.id}
        )
        todos_nb_before_delete = Todo.objects.count()

        # When
        response = self.client.delete(url)

        # Then
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(Todo.objects.count(), todos_nb_before_delete - 1)
