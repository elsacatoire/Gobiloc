import { FolderOpen, Pentagon, PiggyBank, SquareCheck } from "lucide-react";

// The pages of the menu, for the bar of a phone and the header of a computer.
export const menuItems = [
	{ href: "/", icon: Pentagon, label: "home" },
	{ href: "/list", icon: SquareCheck, label: "lists" },
	{ href: "/expense", icon: PiggyBank, label: "budget" },
	{ href: "/documents", icon: FolderOpen, label: "documents" },
] as const;
