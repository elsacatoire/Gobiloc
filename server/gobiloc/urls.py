from django.contrib import admin
from django.urls import include, path
from rest_framework import routers
from rest_framework_nested.routers import NestedSimpleRouter
from rest_framework_simplejwt.views import TokenBlacklistView, TokenRefreshView

from api.views.budget_view import BudgetViewSet
from api.views.document_view import DocumentViewSet
from api.views.expense_view import ExpenseViewSet
from api.views.flat_share_view import FlatShareViewSet
from api.views.invitation_view import AcceptInvitationViewSet, CreateInvitationViewSet
from api.views.profile_suggestion_view import ProfileSuggestionViewSet
from api.views.repayment_view import RepaymentViewSet
from api.views.task_view import TaskViewSet
from api.views.todo_view import TodoViewSet
from api.views.token_view import LoginView
from api.views.user_view import UserViewSet

router = routers.SimpleRouter()
router.register("user", UserViewSet, basename="user")
router.register("flat", FlatShareViewSet, basename="flat")
router.register("accept-invite", AcceptInvitationViewSet, basename="accept-invite")

# Suggestions for the lists of the profile: create only, read in the admin.
router.register(
    "profile-suggestion", ProfileSuggestionViewSet, basename="profile-suggestion"
)

# Everything under /flat/<flat_pk>/.
flat_router = NestedSimpleRouter(router, r"flat", lookup="flat")
flat_router.register(
    r"create-invite", CreateInvitationViewSet, basename="create-invite"
)
flat_router.register(r"todo", TodoViewSet, basename="flat-todo")
flat_router.register(r"budget", BudgetViewSet, basename="flat-budget")
flat_router.register(r"document", DocumentViewSet, basename="flat-document")

# One level deeper: /flat/<flat_pk>/todo/<todo_pk>/ and .../budget/<budget_pk>/.
task_router = NestedSimpleRouter(flat_router, r"todo", lookup="todo")
task_router.register(r"task", TaskViewSet, basename="todo-task")
budget_router = NestedSimpleRouter(flat_router, r"budget", lookup="budget")
budget_router.register(r"expense", ExpenseViewSet, basename="budget-expense")
budget_router.register(r"repayment", RepaymentViewSet, basename="budget-repayment")

# Errors raised outside a view of the API keep the shape of the API errors.
handler404 = "api.errors.not_found"
handler500 = "api.errors.server_error"

prefix = "api/v1/"
urlpatterns = [
    path("admin/", admin.site.urls),
    path(prefix, include(router.urls)),
    path(prefix, include(flat_router.urls)),
    path(prefix, include(task_router.urls)),
    path(prefix, include(budget_router.urls)),
    path(f"{prefix}token/", LoginView.as_view(), name="token_obtain_pair"),
    path(f"{prefix}token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    # Logout: blacklists the refresh token sent in the body.
    path(f"{prefix}token/logout/", TokenBlacklistView.as_view(), name="token_logout"),
]
