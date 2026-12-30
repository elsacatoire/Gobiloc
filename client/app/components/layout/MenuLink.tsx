"use client";

import { cn } from "@/app/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type React from "react";

type MenuLinkProps = React.ComponentProps<typeof Link> & {
	href: string;
	// What the link of the page now open has on top of its look.
	activeClassName?: string;
};

const MenuLink = ({
	href,
	className,
	activeClassName = "font-bold underline decoration-wavy underline-offset-4",
	...props
}: MenuLinkProps) => {
	const isActive = usePathname() === href;
	return (
		<Link
			href={href}
			aria-current={isActive ? "page" : undefined}
			className={cn(className, isActive && activeClassName)}
			{...props}
		/>
	);
};

export default MenuLink;
