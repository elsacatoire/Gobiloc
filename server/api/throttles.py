"""Rate limits for the routes that accept guesses (login, registration, invitations)
and for the suggestion box of the profile.

The rates are the `THROTTLE_RATES` setting, read on each request. Counters live
in Django's cache: with the default in-memory cache they are per process, so a
deployment with several workers needs a shared cache (Redis, Memcached).
"""

from django.conf import settings
from rest_framework.throttling import SimpleRateThrottle


class SettingsRateThrottle(SimpleRateThrottle):
    def get_rate(self):
        return settings.THROTTLE_RATES.get(self.scope)

    def key(self, ident):
        return self.cache_format % {"scope": self.scope, "ident": ident}


class IPThrottle(SettingsRateThrottle):
    def get_cache_key(self, request, view):
        return self.key(self.get_ident(request))


class LoginIPThrottle(IPThrottle):
    scope = "login_ip"


class LoginAccountThrottle(SettingsRateThrottle):
    """Limits the attempts on one account, wherever they come from."""

    scope = "login_account"

    def get_cache_key(self, request, view):
        email = request.data.get("email")
        if not isinstance(email, str) or not email.strip():
            return None
        return self.key(email.strip().lower())


class RegisterIPThrottle(IPThrottle):
    scope = "register_ip"


class AcceptInviteIPThrottle(IPThrottle):
    scope = "accept_invite_ip"


class UserThrottle(SettingsRateThrottle):
    def get_cache_key(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return None
        return self.key(request.user.pk)


class AcceptInviteUserThrottle(UserThrottle):
    scope = "accept_invite_user"


class ProfileSuggestionUserThrottle(UserThrottle):
    scope = "profile_suggestion_user"
