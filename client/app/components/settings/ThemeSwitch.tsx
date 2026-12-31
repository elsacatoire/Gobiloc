"use client";

import { useTheme } from "@/context/ThemeContext";
import { type Theme, themes, writeThemeCookie } from "@/utils/theme";
import { useTranslations } from "next-intl";
import PreferenceSelect from "./PreferenceSelect";

type ThemeSwitchProps = {
	className?: string;
};

// Not kept in the account: a phone and a computer can have a theme each.
const ThemeSwitch = ({ className }: ThemeSwitchProps) => {
	const t = useTranslations("common.theme");
	return (
		<PreferenceSelect<Theme>
			label={t("label")}
			value={useTheme()}
			options={themes.map((value) => ({ value, label: t(value) }))}
			writeCookie={writeThemeCookie}
			className={className}
		/>
	);
};

export default ThemeSwitch;
