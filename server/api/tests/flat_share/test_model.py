# tests/flat_share/test_model.py

from django.core.exceptions import ValidationError
from django.test import TestCase

from api.models.flat_share_model import FlatShare
from api.tests.helpers import make_flat, make_user


class TestFlatShareModel(TestCase):
    def test_flat_share_creation(self):
        flat = FlatShare(name="Test Flat", description="This is a test flat")
        flat.save()
        self.assertIsNotNone(flat.id)

    def test_flat_share_name_length(self):
        with self.assertRaises(ValidationError):
            FlatShare(name="a" * 51, description="Test").full_clean()

    def test_flat_share_description_length(self):
        with self.assertRaises(ValidationError):
            FlatShare(name="Test", description="a" * 256).full_clean()

    def test_flat_share_creation_without_description(self):
        flat = FlatShare(name="Test Flat")
        flat.save()
        self.assertIsNotNone(flat.id)
        self.assertIsNone(flat.description)


class FlatShareRulesTest(TestCase):
    def test_delete_if_empty_keeps_a_flat_with_a_member(self):
        flat = make_flat()
        make_user("member", flat)

        flat.delete_if_empty()

        self.assertTrue(FlatShare.objects.filter(pk=flat.pk).exists())

    def test_delete_if_empty_deletes_a_flat_without_member(self):
        empty = make_flat("Empty")

        empty.delete_if_empty()

        self.assertFalse(FlatShare.objects.filter(pk=empty.pk).exists())


class UserHasFlatTest(TestCase):
    def test_has_flat(self):
        self.assertIs(make_user("member", make_flat()).has_flat, True)

    def test_has_no_flat(self):
        self.assertIs(make_user("alone").has_flat, False)
