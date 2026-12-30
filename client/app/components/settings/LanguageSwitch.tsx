"use client";

import { type Locale, localeNames, locales } from "@/i18n/config";
import { writeLocaleCookie } from "@/i18n/preferences";
import { useLocale, useTranslations } from "next-intl";
import PreferenceSelect from "./PreferenceSelect";

type LanguageSwitchProps = {
	className?: string;
	onChosen?: (locale: Locale) => void;
};

// Lets the user choose the language of the interface.
const LanguageSwitch = (props: LanguageSwitchProps) => {
	const t = useTranslations("common.language");
	const locale = useLocale();
	return (
		<PreferenceSelect<Locale>
			label={t("label")}
			value={locale}
			// Each language is named in itself, and marked as such.
			options={locales.map((value) => ({
				value,
				label: localeNames[value],
				lang: value,
			}))}
			writeCookie={writeLocaleCookie}
			toPreferences={(language) => ({ language })}
			{...props}
		/>
	);
};

export default LanguageSwitch;
