import { I18nProvider } from "@/i18n/I18nProvider";
import {
	type Locale,
	type WritingStyle,
	defaultLocale,
	defaultWritingStyle,
} from "@/i18n/config";
import { type RenderOptions, render } from "@testing-library/react";
import type { ReactElement } from "react";

type IntlRenderOptions = RenderOptions & {
	locale?: Locale;
	writingStyle?: WritingStyle;
};

// Renders a component with the French texts in the standard writing style,
// like the app does. A test can ask for another locale or writing style.
export const renderWithIntl = (
	ui: ReactElement,
	{
		locale = defaultLocale,
		writingStyle = defaultWritingStyle,
		...options
	}: IntlRenderOptions = {},
) =>
	render(
		<I18nProvider locale={locale} writingStyle={writingStyle}>
			{ui}
		</I18nProvider>,
		options,
	);
