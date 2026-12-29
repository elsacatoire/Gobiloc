"use client";

import Select from "@/app/components/common/Select";
import { type Currency, currencies, currencyName } from "@/utils/currency";
import { useLocale, useTranslations } from "next-intl";
import type React from "react";

type CurrencySelectProps = Omit<
	React.ComponentProps<typeof Select>,
	"value" | "onChange" | "children"
> & {
	value: Currency;
	onChange: (currency: Currency) => void;
};

// The currencies a budget can have, each with its code and its name.
const CurrencySelect = ({ onChange, ...props }: CurrencySelectProps) => {
	const t = useTranslations("budget.currency");
	const locale = useLocale();
	return (
		<Select
			{...props}
			onChange={(event) => onChange(event.target.value as Currency)}
		>
			{currencies.map((code) => (
				<option key={code} value={code}>
					{t("option", { code, name: currencyName(code, locale) })}
				</option>
			))}
		</Select>
	);
};

export default CurrencySelect;
