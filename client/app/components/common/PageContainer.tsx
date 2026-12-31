import { cn } from "@/app/lib/utils";
import type React from "react";

// `wide` for two columns, `text` for what is read, `form` for one short form.
const widths = {
	page: "max-w-4xl",
	wide: "max-w-5xl",
	text: "max-w-2xl",
	form: "max-w-[350px]",
};

type PageContainerProps = {
	width?: keyof typeof widths;
	children: React.ReactNode;
};

const PageContainer = ({ width = "page", children }: PageContainerProps) => (
	<div
		className={cn("mx-auto flex w-full flex-col gap-4 md:gap-6", widths[width])}
	>
		{children}
	</div>
);

export default PageContainer;
