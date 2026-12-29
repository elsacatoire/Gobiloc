import { createQueryClient } from "@/api/queryClient";
import { ConfirmProvider } from "@/context/ConfirmProvider";
import { I18nProvider } from "@/i18n/I18nProvider";
import {
	type Locale,
	type WritingStyle,
	defaultLocale,
	defaultWritingStyle,
} from "@/i18n/config";
import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type RenderOptions, render } from "@testing-library/react";
import type { ReactElement } from "react";

type IntlRenderOptions = RenderOptions & {
	locale?: Locale;
	writingStyle?: WritingStyle;
	queryClient?: QueryClient;
};

// Renders a component with the French texts in the standard writing style,
// like the app does, with an empty cache of the API and the dialog
// that asks before a deletion. A test can ask for
// another locale or writing style, or give a cache that several pages share.
export const renderWithIntl = (
	ui: ReactElement,
	{
		locale = defaultLocale,
		writingStyle = defaultWritingStyle,
		queryClient = createQueryClient(),
		...options
	}: IntlRenderOptions = {},
) =>
	render(
		<I18nProvider locale={locale} writingStyle={writingStyle}>
			<QueryClientProvider client={queryClient}>
				<ConfirmProvider>{ui}</ConfirmProvider>
			</QueryClientProvider>
		</I18nProvider>,
		options,
	);
