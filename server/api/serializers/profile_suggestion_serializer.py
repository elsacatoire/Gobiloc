# api/serializers/profile_suggestion_serializer.py

import unicodedata

from rest_framework import serializers

from api.errors import ErrorCode
from api.models.profile_suggestion_model import ProfileSuggestion


class ProfileSuggestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProfileSuggestion
        # No id and no `reviewed`: a suggestion is sent, never read back.
        fields = ["kind", "text", "language"]

    def validate_text(self, text):
        # One line of text: no line break, tab or other control character.
        if any(unicodedata.category(char).startswith("C") for char in text):
            raise serializers.ValidationError(
                "Control characters are not allowed.", code=ErrorCode.INVALID
            )
        return text
