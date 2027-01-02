import os
from io import StringIO
from unittest import mock

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings

from api.models import (
    Budget,
    Document,
    Expense,
    FlatShare,
    Repayment,
    Task,
    Todo,
    User,
)

# A value for these tests only: the command never ships a password.
PASSWORD = "seed-demo-test-value-42"


@override_settings(DEBUG=True)
class SeedDemoCommandTest(TestCase):
    def seed(self, **options):
        call_command("seed_demo", stdout=StringIO(), **options)

    def test_creates_two_flats_and_four_accounts(self):
        # When
        self.seed(password=PASSWORD)

        # Then
        self.assertEqual(FlatShare.objects.count(), 2)
        self.assertEqual(User.objects.count(), 4)
        flat_a, flat_b = FlatShare.objects.order_by("pk")
        self.assertEqual(flat_a.users.count(), 2)
        self.assertEqual(flat_b.users.count(), 1)
        self.assertEqual(Todo.objects.filter(flat_share=flat_a).count(), 1)
        self.assertEqual(Task.objects.filter(todo__flat_share=flat_a).count(), 3)
        self.assertEqual(Budget.objects.filter(flat_share=flat_a).count(), 1)
        self.assertEqual(Expense.objects.filter(budget__flat_share=flat_a).count(), 3)
        members = list(flat_a.users.order_by("pk").values_list("pk", flat=True))
        for expense in Expense.objects.all():
            self.assertEqual(expense.shared_by, members)
        self.assertEqual(Repayment.objects.filter(budget__flat_share=flat_a).count(), 1)
        self.assertEqual(Document.objects.filter(flat_share=flat_a).count(), 4)
        self.assertFalse(Document.objects.filter(flat_share=flat_b).exists())
        user = User.objects.get(email="alice@demo.gobiloc.test")
        self.assertTrue(user.check_password(PASSWORD))

    def test_one_account_has_no_flat(self):
        self.seed(password=PASSWORD)
        dave = User.objects.get(email="dave@demo.gobiloc.test")
        dave.flat_share = FlatShare.objects.order_by("pk").first()
        dave.save()

        # A later run takes the account out of the flat it joined by hand.
        self.seed(password=PASSWORD)

        dave.refresh_from_db()
        self.assertIsNone(dave.flat_share)
        self.assertTrue(dave.check_password(PASSWORD))

    def test_gives_the_accounts_some_profile_data(self):
        self.seed(password=PASSWORD)

        alice = User.objects.get(email="alice@demo.gobiloc.test")
        bob = User.objects.get(email="bob@demo.gobiloc.test")
        self.assertEqual(alice.pronouns, "she/her")
        self.assertEqual(alice.diet, "vegetarian")
        self.assertEqual(alice.allergens, ["peanuts"])
        self.assertIs(alice.gender_hidden, True)
        self.assertIs(bob.diet_hidden, True)
        self.assertEqual(bob.status, "away")
        self.assertFalse(bob.status_has_ended)

    def test_running_twice_keeps_a_profile_changed_by_hand(self):
        self.seed(password=PASSWORD)
        User.objects.filter(email="alice@demo.gobiloc.test").update(
            pronouns="they/them", allergens=[]
        )

        self.seed(password=PASSWORD)

        alice = User.objects.get(email="alice@demo.gobiloc.test")
        self.assertEqual(alice.pronouns, "they/them")
        self.assertEqual(alice.allergens, [])

    def test_running_twice_creates_nothing_more(self):
        # Given
        self.seed(password=PASSWORD)
        models = (FlatShare, User, Todo, Task, Budget, Expense, Repayment, Document)
        before = [model.objects.count() for model in models]

        # When
        self.seed(password=PASSWORD)

        # Then
        self.assertEqual([model.objects.count() for model in models], before)

    def test_reads_the_password_from_the_environment(self):
        with mock.patch.dict(os.environ, {"DEMO_PASSWORD": PASSWORD}):
            self.seed()

        user = User.objects.get(email="carol@demo.gobiloc.test")
        self.assertTrue(user.check_password(PASSWORD))

    def test_fails_without_a_password(self):
        with mock.patch.dict(os.environ):
            os.environ.pop("DEMO_PASSWORD", None)
            with self.assertRaisesMessage(CommandError, "DEMO_PASSWORD"):
                self.seed()

        self.assertEqual(User.objects.count(), 0)

    def test_refuses_to_run_when_debug_is_off(self):
        for value in (False, "False", ""):
            with (
                self.subTest(debug=value),
                override_settings(DEBUG=value),
                self.assertRaisesMessage(CommandError, "DEBUG"),
            ):
                self.seed(password=PASSWORD)

        self.assertEqual(FlatShare.objects.count(), 0)
