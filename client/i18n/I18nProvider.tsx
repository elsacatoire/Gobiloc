"use client";

import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import type { Locale } from "./config";
import { getMessages } from "./messages";

type I18nProviderProps = {
	locale: Locale;
	children: ReactNode;
};

// Gives the texts of the locale to every component below it.
export const I18nProvider = ({ locale, children }: I18nProviderProps) => (
	<NextIntlClientProvider
		locale={locale}
		messages={getMessages(locale)}
		timeZone={Intl.DateTimeFormat().resolvedOptions().timeZone}
	>
		{children}
	</NextIntlClientProvider>
);
