from urllib.parse import urlsplit

from rest_framework import serializers

from api.errors import ErrorCode
from api.models import Document
from api.models.document_model import URL_MAX_LENGTH


def validate_document_url(value):
    """Refuse anything that is not a plain `https://host/...` link.

    The link is shown to the flatmates as something to click: `javascript:`,
    `data:` and the like must never get there, and `http:` would send the
    address of a private document in clear. The URL is parsed, never requested.
    """
    # A control character or a space has no place in a URL, and browsers drop
    # some of them before reading the scheme ("java\tscript:").
    if any(char.isspace() or not char.isprintable() for char in value):
        raise serializers.ValidationError(
            "The link holds a space or a control character.", code=ErrorCode.INVALID
        )

    try:
        parts = urlsplit(value)
        host = parts.hostname
        _ = parts.port  # raises ValueError on a port that is not a number
    except ValueError as error:
        raise serializers.ValidationError(
            "This is not a valid link.", code=ErrorCode.INVALID
        ) from error

    if parts.scheme.lower() != "https" or not value.lower().startswith("https://"):
        raise serializers.ValidationError(
            "The link must start with https://.", code=ErrorCode.URL_NOT_HTTPS
        )
    if not host or "\\" in value:
        raise serializers.ValidationError(
            "This is not a valid link.", code=ErrorCode.INVALID
        )
    # `https://drive.example@evil.test/` shows one site and opens another.
    if parts.username is not None or parts.password is not None:
        raise serializers.ValidationError(
            "The link must not hold a username or a password.",
            code=ErrorCode.INVALID,
        )
    return value


class DocumentSerializer(serializers.ModelSerializer):
    url = serializers.CharField(
        max_length=URL_MAX_LENGTH, validators=[validate_document_url]
    )
    # `{id, username, has_left}` of the person who added the link, `has_left` once they
    # are no longer in the flat; null once they have deleted their account.
    added_by = serializers.SerializerMethodField()

    class Meta:
        model = Document
        fields = [
            "id",
            "title",
            "category",
            "url",
            "note",
            "added_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["created_at", "updated_at"]

    def get_added_by(self, document):
        author = document.added_by
        if author is None:
            return None
        return {
            "id": author.pk,
            "username": author.username,
            "has_left": author.flat_share_id != document.flat_share_id,
        }
