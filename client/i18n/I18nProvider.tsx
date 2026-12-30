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

// For the writing-style switch only: the texts already come in the right style.
export const useWritingStyle = () => useContext(WritingStyleContext);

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
