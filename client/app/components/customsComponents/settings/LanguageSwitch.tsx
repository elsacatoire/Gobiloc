"use client";

import {
	LOCALE_COOKIE,
	type Locale,
	localeNames,
	locales,
} from "@/i18n/config";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useId } from "react";

const ONE_YEAR = 60 * 60 * 24 * 365;

type LanguageSwitchProps = {
	className?: string;
};

// Lets the user choose the language of the interface. The choice is kept in a
// cookie, which the server reads to render the pages.
export const LanguageSwitch = ({ className = "" }: LanguageSwitchProps) => {
	const t = useTranslations("common.language");
	const locale = useLocale();
	const router = useRouter();
	const id = useId();

	const changeLocale = (next: Locale) => {
		document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
		// Asks the server for the page again, in the new language.
		router.refresh();
	};

	return (
		<div className={`flex items-center gap-2 ${className}`}>
			<label htmlFor={id}>{t("label")}</label>
			<select
				id={id}
				value={locale}
				onChange={(event) => changeLocale(event.target.value as Locale)}
				className="rounded border border-slate-500 bg-white px-2 py-1 text-gray-800"
			>
				{locales.map((value) => (
					// Each language is named in itself, and marked as such.
					<option key={value} value={value} lang={value}>
						{localeNames[value]}
					</option>
				))}
			</select>
		</div>
	);
};
