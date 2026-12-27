import { I18nProvider } from "@/i18n/I18nProvider";
import { defaultLocale } from "@/i18n/config";
import { type RenderOptions, render } from "@testing-library/react";
import type { ReactElement } from "react";

// Renders a component with the French texts, like the app does.
export const renderWithIntl = (ui: ReactElement, options?: RenderOptions) =>
	render(<I18nProvider locale={defaultLocale}>{ui}</I18nProvider>, options);
