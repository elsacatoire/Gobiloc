"use client";

import { type Theme, defaultTheme } from "@/utils/theme";
import { type ReactNode, createContext, useContext } from "react";

const ThemeContext = createContext<Theme>(defaultTheme);

// For the theme switch only: the colours come from the class of <html>.
export const useTheme = () => useContext(ThemeContext);

type ThemeProviderProps = {
	theme: Theme;
	children: ReactNode;
};

export const ThemeProvider = ({ theme, children }: ThemeProviderProps) => (
	<ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
);
