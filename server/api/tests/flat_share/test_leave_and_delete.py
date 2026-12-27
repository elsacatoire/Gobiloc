from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import Budget, Expense, FlatShare, Todo, User
from api.models.invitation_model import Invitation


class LeaveAndDeleteTestCase(APITestCase):
    def setUp(self):
        self.flat = FlatShare.objects.create(name="Flat A")
        self.other_flat = FlatShare.objects.create(name="Flat B")
        self.alice = self._user("alice", self.flat)
        self.bob = self._user("bob", self.flat)
        self.carol = self._user("carol", self.other_flat)
        self.budget = Budget.objects.create(name="Common", flat_share=self.flat)
        self.expense = Expense.objects.create(
            budget=self.budget,
            description="Groceries",
            amount=40,
            user=self.alice,
            date=timezone.now(),
        )

    def _user(self, name, flat):
        user = User.objects.create_user(
            username=name, email=f"{name}@test.com", password="password"
        )
        user.flat_share = flat
        user.save()
        return user

    def _leave(self, flat):
        return self.client.post(reverse("flat-leave", kwargs={"pk": flat.pk}))


class LeaveFlatTest(LeaveAndDeleteTestCase):
    def test_member_leaves_and_their_expenses_stay(self):
        self.client.force_authenticate(user=self.alice)

        response = self._leave(self.flat)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.alice.refresh_from_db()
        self.assertIsNone(self.alice.flat_share)
        self.assertTrue(FlatShare.objects.filter(pk=self.flat.pk).exists())

        self.client.force_authenticate(user=self.bob)
        budgets = self.client.get(f"/api/v1/flat/{self.flat.pk}/budget/").data
        self.assertEqual(
            [(e["description"], e["username"]) for e in budgets[0]["expenses"]],
            [("Groceries", "alice")],
        )

    def test_leaving_deletes_the_invitations_the_member_sent(self):
        Invitation.objects.create(
            invited_by=self.alice, flat_share=self.flat, code="alice-code"
        )
        Invitation.objects.create(
            invited_by=self.bob, flat_share=self.flat, code="bob-code"
        )
        self.client.force_authenticate(user=self.alice)

        self._leave(self.flat)

        self.assertEqual(
            list(Invitation.objects.values_list("code", flat=True)), ["bob-code"]
        )

    def test_flat_is_deleted_when_the_last_member_leaves(self):
        Todo.objects.create(name="Shopping", flat_share=self.other_flat)
        self.client.force_authenticate(user=self.carol)

        response = self._leave(self.other_flat)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(FlatShare.objects.filter(pk=self.other_flat.pk).exists())
        self.assertFalse(Todo.objects.filter(name="Shopping").exists())
        self.assertTrue(User.objects.filter(pk=self.carol.pk).exists())

    def test_cannot_leave_a_flat_one_is_not_in(self):
        self.client.force_authenticate(user=self.carol)

        response = self._leave(self.flat)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.carol.refresh_from_db()
        self.assertEqual(self.carol.flat_share, self.other_flat)

    def test_leaving_needs_a_login(self):
        response = self._leave(self.flat)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_a_user_who_left_can_create_a_flat(self):
        self.client.force_authenticate(user=self.alice)
        self._leave(self.flat)

        response = self.client.post(
            reverse("flat-list"), {"name": "New flat"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)


class DeleteAccountTest(LeaveAndDeleteTestCase):
    def _delete(self, user):
        return self.client.delete(reverse("user-detail", kwargs={"pk": user.pk}))

    def test_account_is_deleted_and_its_expenses_stay_without_a_payer(self):
        self.client.force_authenticate(user=self.alice)

        response = self._delete(self.alice)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(User.objects.filter(pk=self.alice.pk).exists())
        self.assertTrue(FlatShare.objects.filter(pk=self.flat.pk).exists())

        self.client.force_authenticate(user=self.bob)
        budgets = self.client.get(f"/api/v1/flat/{self.flat.pk}/budget/").data
        self.assertEqual(
            [
                (e["description"], e["user"], e["username"])
                for e in budgets[0]["expenses"]
            ],
            [("Groceries", None, None)],
        )

    def test_flat_is_deleted_with_its_last_member(self):
        self.client.force_authenticate(user=self.carol)

        response = self._delete(self.carol)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(FlatShare.objects.filter(pk=self.other_flat.pk).exists())

    def test_account_without_a_flat_is_deleted(self):
        loner = User.objects.create_user(
            username="dan", email="dan@test.com", password="password"
        )
        self.client.force_authenticate(user=loner)

        response = self._delete(loner)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(User.objects.filter(pk=loner.pk).exists())

    def test_cannot_delete_someone_else(self):
        self.client.force_authenticate(user=self.bob)

        response = self._delete(self.alice)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(User.objects.filter(pk=self.alice.pk).exists())

    def test_deleted_account_can_no_longer_log_in(self):
        self.client.force_authenticate(user=self.alice)
        self._delete(self.alice)
        self.client.force_authenticate(user=None)

        response = self.client.post(
            reverse("token_obtain_pair"),
            {"email": "alice@test.com", "password": "password"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
