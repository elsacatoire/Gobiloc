import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";

// Types the keys of useTranslations() from the French catalog.
declare module "next-intl" {
	interface AppConfig {
		Locale: Locale;
		Messages: Messages;
	}
}
