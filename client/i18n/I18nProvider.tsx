"use client";

import { NextIntlClientProvider } from "next-intl";
import { type ReactNode, createContext, useContext } from "react";
import { type Locale, type WritingStyle, defaultWritingStyle } from "./config";
import { getMessages } from "./messages";

type I18nProviderProps = {
	locale: Locale;
	writingStyle: WritingStyle;
	children: ReactNode;
};

const WritingStyleContext = createContext<WritingStyle>(defaultWritingStyle);

// The writing style the user chose, also while the current language has no
// variant for it. Only the writing-style switch needs it: texts already come
// in the right style.
export const useWritingStyle = () => useContext(WritingStyleContext);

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
		<WritingStyleContext.Provider value={writingStyle}>
			{children}
		</WritingStyleContext.Provider>
	</NextIntlClientProvider>
);
