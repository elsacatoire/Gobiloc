import { FolderOpen, Pentagon, PiggyBank, SquareCheck } from "lucide-react";

export const menuItems = [
	{ href: "/", icon: Pentagon, label: "home" },
	{ href: "/list", icon: SquareCheck, label: "lists" },
	{ href: "/budget", icon: PiggyBank, label: "budget" },
	{ href: "/documents", icon: FolderOpen, label: "documents" },
] as const;
