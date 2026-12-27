from django.conf import settings
from django.test.runner import DiscoverRunner


class GobilocTestRunner(DiscoverRunner):
    """Turns the rate limits off for the test run.

    Tests log in and register many times from one address. A test about
    throttling sets its own rates with `override_settings(THROTTLE_RATES=...)`.
    """

    def setup_test_environment(self, **kwargs):
        super().setup_test_environment(**kwargs)
        settings.THROTTLE_RATES = dict.fromkeys(settings.THROTTLE_RATES)
