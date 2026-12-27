"use client";

import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import type { Locale, WritingStyle } from "./config";
import { getMessages } from "./messages";

type I18nProviderProps = {
	locale: Locale;
	writingStyle: WritingStyle;
	children: ReactNode;
};

// Gives the texts of the locale, in the writing style, to every component
// below it.
export const I18nProvider = ({
	locale,
	writingStyle,
	children,
}: I18nProviderProps) => (
	<NextIntlClientProvider
		locale={locale}
		messages={getMessages(locale, writingStyle)}
		timeZone={Intl.DateTimeFormat().resolvedOptions().timeZone}
	>
		{children}
	</NextIntlClientProvider>
);
