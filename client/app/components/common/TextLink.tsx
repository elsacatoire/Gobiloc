import { cn } from "@/app/lib/utils";
import Link from "next/link";
import type React from "react";

// A link in a text, or alone on its line: the same colour before and after the
// visit, always underlined. `className` is for its place and its weight. A link
// that looks like a button is `<Button asChild><Link …/></Button>`.
const TextLink = ({
	className,
	...props
}: React.ComponentProps<typeof Link>) => (
	<Link
		className={cn(
			"rounded-sm text-primary underline underline-offset-2 ring-offset-background hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
			className,
		)}
		{...props}
	/>
);

export default TextLink;
