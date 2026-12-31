"use client";

import { useWritingStyle } from "@/i18n/I18nProvider";
import {
	type WritingStyle,
	hasInclusiveVariant,
	writingStyles,
} from "@/i18n/config";
import { writeWritingStyleCookie } from "@/i18n/preferences";
import { useLocale, useTranslations } from "next-intl";
import PreferenceSelect from "./PreferenceSelect";

type WritingStyleSwitchProps = {
	className?: string;
	onChosen?: (writingStyle: WritingStyle) => void;
};

// Lets the user choose the writing style of the interface, standard or
// inclusive. Nothing is shown for a language that has no inclusive variant.
const WritingStyleSwitch = (props: WritingStyleSwitchProps) => {
	const t = useTranslations("common.writing");
	const locale = useLocale();
	const writingStyle = useWritingStyle();

	if (!hasInclusiveVariant(locale)) {
		return null;
	}
	return (
		<PreferenceSelect<WritingStyle>
			label={t("label")}
			value={writingStyle}
			options={writingStyles.map((value) => ({ value, label: t(value) }))}
			writeCookie={writeWritingStyleCookie}
			toPreferences={(writing_style) => ({ writing_style })}
			{...props}
		/>
	);
};

export default WritingStyleSwitch;
