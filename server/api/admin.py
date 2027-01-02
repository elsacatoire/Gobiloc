from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from api.models import (
    Budget,
    Document,
    Expense,
    ExpenseShare,
    FlatShare,
    Invitation,
    ProfileSuggestion,
    Repayment,
    Task,
    Todo,
    User,
)

admin.site.register(FlatShare)
admin.site.register(Todo)
admin.site.register(Task)
admin.site.register(Budget)
admin.site.register(Repayment)
admin.site.register(Invitation)
admin.site.register(Document)


class ExpenseShareInline(admin.TabularInline):
    """Who shares the expense: without anyone, nobody would owe it."""

    model = ExpenseShare
    extra = 0
    min_num = 1

    def get_formset(self, request, obj=None, **kwargs):
        # `min_num` alone shows a row, and does not ask for it.
        return super().get_formset(request, obj, validate_min=True, **kwargs)


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    inlines = (ExpenseShareInline,)


@admin.register(User)
class AccountAdmin(UserAdmin):
    """Django's own page for accounts: a password is hashed, and never shown.

    The profile (gender, diet, allergies…) is left out: helping someone with their
    account does not need it.
    """

    list_display = ("email", "username", "flat_share", "is_staff")
    list_select_related = ("flat_share",)
    ordering = ("email",)
    fieldsets = (
        (None, {"fields": ("email", "username", "password", "flat_share")}),
        (
            "Permissions",
            {
                "fields": (
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                )
            },
        ),
        ("Dates", {"fields": ("last_login", "date_joined")}),
    )
    add_fieldsets = (
        (None, {"fields": ("email", "username", "password1", "password2")}),
    )

    def get_queryset(self, request):
        # The placeholders are nobody's account.
        return super().get_queryset(request).filter(is_placeholder=False)

    # Like in the app: the amounts of the budgets stay.
    def delete_model(self, request, obj):
        obj.delete_account()

    def delete_queryset(self, request, queryset):
        for user in queryset:
            user.delete_account()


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
