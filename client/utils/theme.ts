import { writeCookie } from "@/i18n/preferences";

// "system" follows the device.
export const themes = ["system", "light", "dark"] as const;

export type Theme = (typeof themes)[number];

export const defaultTheme: Theme = "system";

export const THEME_COOKIE = "theme";

export const resolveTheme = (cookie: string | undefined): Theme =>
	themes.find((theme) => theme === cookie) ?? defaultTheme;

// The class of <html> (app/globals.css). None: the CSS follows the device.
export const themeClass = (theme: Theme): string | undefined =>
	theme === "system" ? undefined : theme;

export const writeThemeCookie = (theme: Theme) =>
	writeCookie(THEME_COOKIE, theme);
