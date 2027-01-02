"""The links to the documents of a flat: `flat/<id>/document/`."""

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from api.models import Document, FlatShare, User
from api.tests.helpers import field_codes

URL = "https://drive.example.test/file/d/abc123/view?usp=sharing"


class DocumentTestCase(APITestCase):
    def setUp(self):
        self.flat = FlatShare.objects.create(name="Flat A")
        self.other_flat = FlatShare.objects.create(name="Flat B")
        self.member = self._user("member", self.flat)
        self.flatmate = self._user("flatmate", self.flat)
        self.outsider = self._user("outsider", self.other_flat)
        self.homeless = self._user("homeless", None)
        self.client.force_authenticate(user=self.member)

    def _user(self, name, flat):
        return User.objects.create_user(
            username=name,
            email=f"{name}@test.com",
            password="password",
            flat_share=flat,
        )

    def _document(self, flat=None, **fields):
        values = {
            "flat_share": flat or self.flat,
            "title": "Lease",
            "category": "lease",
            "url": URL,
            "added_by": self.member,
            **fields,
        }
        return Document.objects.create(**values)

    def list_url(self, flat=None):
        return reverse("flat-document-list", kwargs={"flat_pk": (flat or self.flat).pk})

    def detail_url(self, document, flat=None):
        return reverse(
            "flat-document-detail",
            kwargs={"flat_pk": (flat or self.flat).pk, "pk": document.pk},
        )


class DocumentCrudTest(DocumentTestCase):
    def test_lists_the_documents_of_the_flat_only(self):
        self._document(title="Lease")
        self._document(title="Theirs", flat=self.other_flat, added_by=self.outsider)

        response = self.client.get(self.list_url())

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["title"] for item in response.data], ["Lease"])
        self.assertEqual(
            set(response.data[0]),
            {
                "id",
                "title",
                "category",
                "url",
                "note",
                "added_by",
                "created_at",
                "updated_at",
            },
        )
        self.assertEqual(
            response.data[0]["added_by"],
            {"id": self.member.pk, "username": "member", "has_left": False},
        )

    def test_lists_nothing_for_a_flat_without_document(self):
        response = self.client.get(self.list_url())

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [])

    def test_creates_a_document_for_the_flat_of_the_url(self):
        body = {
            "title": "Home insurance",
            "category": "insurance",
            "url": URL,
            "note": "Renewed each September",
            # Ignored: the flat comes from the URL and the author is the user.
            "flat_share": self.other_flat.pk,
            "added_by": self.flatmate.pk,
        }

        response = self.client.post(self.list_url(), body, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        document = Document.objects.get(pk=response.data["id"])
        self.assertEqual(document.flat_share, self.flat)
        self.assertEqual(document.added_by, self.member)
        self.assertEqual(document.category, "insurance")
        self.assertEqual(document.note, "Renewed each September")

    def test_category_and_note_are_optional(self):
        response = self.client.post(
            self.list_url(), {"title": "Wi-Fi", "url": URL}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["category"], "other")
        self.assertEqual(response.data["note"], "")

    def test_any_member_updates_a_document_and_the_author_stays(self):
        document = self._document()
        self.client.force_authenticate(user=self.flatmate)

        response = self.client.patch(
            self.detail_url(document), {"title": "Lease 2026"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        document.refresh_from_db()
        self.assertEqual(document.title, "Lease 2026")
        self.assertEqual(document.added_by, self.member)

    def test_any_member_deletes_a_document(self):
        document = self._document()
        self.client.force_authenticate(user=self.flatmate)

        response = self.client.delete(self.detail_url(document))

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Document.objects.exists())

    def test_the_author_is_still_named_once_they_left_the_flat(self):
        document = self._document()
        self.member.flat_share = None
        self.member.save()
        self.client.force_authenticate(user=self.flatmate)

        response = self.client.get(self.detail_url(document))

        self.assertEqual(
            response.data["added_by"],
            {
                "id": self.member.pk,
                "username": self.member.username,
                "has_left": True,
            },
        )

    def test_a_document_stays_when_the_account_of_its_author_is_deleted(self):
        document = self._document(added_by=self.flatmate)
        self.flatmate.delete()

        response = self.client.get(self.detail_url(document))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsNone(response.data["added_by"])

    def test_documents_are_deleted_with_the_flat(self):
        self._document()

        self.flat.delete()

        self.assertFalse(Document.objects.exists())


class DocumentValidationTest(DocumentTestCase):
    def post(self, **fields):
        body = {"title": "Lease", "category": "lease", "url": URL, **fields}
        return self.client.post(self.list_url(), body, format="json")

    def test_refuses_a_link_that_is_not_https(self):
        for url in (
            "http://drive.example.test/file",
            "javascript:alert(1)",
            "JavaScript:alert(1)",
            "data:text/html,<script>alert(1)</script>",
            "file:///etc/passwd",
            "ftp://drive.example.test/file",
            "//drive.example.test/file",
            "drive.example.test/file",
            "vbscript:msgbox(1)",
            "https:drive.example.test/file",
        ):
            with self.subTest(url=url):
                response = self.post(url=url)

                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(field_codes(response), [("url", "url_not_https")])
        self.assertFalse(Document.objects.exists())

    def test_refuses_a_link_that_is_not_a_plain_https_address(self):
        for url in (
            "https://",
            "https:///file",
            "https://drive.example.test/a b",
            "https://drive.example.test/\tfile",
            "java\tscript:alert(1)",
            "https://drive.example.test\\@evil.test/",
            "https://user:secret@drive.example.test/file",
            "https://drive.example.test@evil.test/file",
            "https://drive.example.test:port/file",
            "https://[::1/file",
        ):
            with self.subTest(url=url):
                response = self.post(url=url)

                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
                self.assertEqual(field_codes(response), [("url", "invalid")])
        self.assertFalse(Document.objects.exists())

    def test_refuses_a_link_that_is_too_long(self):
        response = self.post(url="https://drive.example.test/" + "a" * 2000)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(field_codes(response), [("url", "max_length")])

    def test_accepts_an_https_link_with_a_port_a_query_and_a_fragment(self):
        url = "HTTPS://Drive.Example.test:8443/f/1?usp=sharing&x=%20y#page=2"

        response = self.post(url=url)

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["url"], url)

    def test_refuses_missing_and_empty_fields(self):
        response = self.client.post(self.list_url(), {"title": " "}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            sorted(field_codes(response)), [("title", "blank"), ("url", "required")]
        )

    def test_refuses_an_unknown_category_and_long_texts(self):
        response = self.post(category="selfie", title="t" * 101, note="n" * 256)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            sorted(field_codes(response)),
            [
                ("category", "invalid_choice"),
                ("note", "max_length"),
                ("title", "max_length"),
            ],
        )

    def test_an_update_checks_the_link_too(self):
        document = self._document()

        response = self.client.patch(
            self.detail_url(document), {"url": "javascript:alert(1)"}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(field_codes(response), [("url", "url_not_https")])
        document.refresh_from_db()
        self.assertEqual(document.url, URL)


class DocumentIsolationTest(DocumentTestCase):
    def setUp(self):
        super().setUp()
        self.document = self._document()
        self.theirs = self._document(
            title="Theirs", flat=self.other_flat, added_by=self.outsider
        )
        body = {"title": "x", "category": "other", "url": URL}
        self.requests = [
            ("get", self.list_url(), None),
            ("post", self.list_url(), body),
            ("get", self.detail_url(self.document), None),
            ("put", self.detail_url(self.document), body),
            ("patch", self.detail_url(self.document), {"title": "x"}),
            ("delete", self.detail_url(self.document), None),
        ]

    def assert_all_answer(self, expected_status, code):
        for method, url, body in self.requests:
            with self.subTest(method=method, url=url):
                response = getattr(self.client, method)(url, body, format="json")
                self.assertEqual(response.status_code, expected_status)
                self.assertEqual(response.data["code"], code)
        self.assertEqual(Document.objects.count(), 2)
        self.document.refresh_from_db()
        self.assertEqual(self.document.title, "Lease")

    def test_member_of_another_flat_is_refused(self):
        self.client.force_authenticate(user=self.outsider)
        self.assert_all_answer(status.HTTP_403_FORBIDDEN, "not_flat_member")

    def test_user_without_flat_is_refused(self):
        self.client.force_authenticate(user=self.homeless)
        self.assert_all_answer(status.HTTP_403_FORBIDDEN, "not_flat_member")

    def test_anonymous_is_refused(self):
        self.client.force_authenticate(user=None)
        self.assert_all_answer(status.HTTP_401_UNAUTHORIZED, "not_authenticated")

    def test_unknown_flat_is_not_found(self):
        url = reverse("flat-document-list", kwargs={"flat_pk": 999999})

        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(response.data["code"], "flat_not_found")

    def test_a_document_of_another_flat_is_not_found_under_the_own_flat(self):
        url = self.detail_url(self.theirs)  # own flat in the path, their document

        for method, body in (
            ("get", None),
            ("patch", {"title": "x"}),
            ("delete", None),
        ):
            with self.subTest(method=method):
                response = getattr(self.client, method)(url, body, format="json")
                self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
                self.assertEqual(response.data["code"], "not_found")
        self.theirs.refresh_from_db()
        self.assertEqual(self.theirs.title, "Theirs")
