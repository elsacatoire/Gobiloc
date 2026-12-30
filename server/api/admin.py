from django.contrib import admin

from api.models import (
    Budget,
    Document,
    Expense,
    FlatShare,
    Invitation,
    ProfileSuggestion,
    Repayment,
    Task,
    Todo,
    User,
)

admin.site.register(User)
admin.site.register(FlatShare)
admin.site.register(Todo)
admin.site.register(Task)
admin.site.register(Budget)
admin.site.register(Expense)
admin.site.register(Repayment)
admin.site.register(Invitation)
admin.site.register(Document)


@admin.register(ProfileSuggestion)
class ProfileSuggestionAdmin(admin.ModelAdmin):
    """The suggestion box of the profile: read, tick as reviewed, delete."""

    list_display = ("text", "kind", "language", "created_at", "reviewed")
    list_filter = ("reviewed", "kind", "language")
    list_editable = ("reviewed",)
    search_fields = ("text",)
    # What the user sent is not rewritten.
    readonly_fields = ("kind", "text", "language", "created_at")

    def has_add_permission(self, request):
        return False
