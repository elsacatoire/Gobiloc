"use client";

import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/app/components/ui/popover";
import Avatar from "@/app/profile/components/Avatar";
import type { FlatmateType } from "@/types/FlatType";
import { avatarSrc } from "@/utils/avatar";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import FlatmateDetails from "./FlatmateDetails";
import FlatmateStatusBadge from "./FlatmateStatusBadge";

// Leaves the time to move the mouse from the name to the popover.
const CLOSE_DELAY_MS = 150;

type FlatmatePopoverProps = {
	flatmate: FlatmateType;
	// What names the flatmate on the page: the content of the button.
	children: ReactNode;
	className?: string;
};

// A flatmate's name that opens a small card about them: on hover and on
// keyboard focus, as a preview that closes by itself, and on click, tap or
// Enter, where it stays open and takes the focus, so that its link can be
// reached without a mouse.
const FlatmatePopover = ({
	flatmate,
	children,
	className = "",
}: FlatmatePopoverProps) => {
	const t = useTranslations("profile.flatmate");
	const [open, setOpen] = useState(false);
	// True once opened by a click: the popover no longer closes by itself.
	const pinned = useRef(false);
	// True while the focus comes back from the popover: not a reason to reopen.
	const returningFocus = useRef(false);
	const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
		undefined,
	);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const contentRef = useRef<HTMLDivElement>(null);

	useEffect(() => () => clearTimeout(closeTimer.current), []);

	const preview = () => {
		clearTimeout(closeTimer.current);
		setOpen(true);
	};

	const closeSoon = () => {
		if (pinned.current) return;
		clearTimeout(closeTimer.current);
		closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
	};

	const handleOpenChange = (next: boolean) => {
		clearTimeout(closeTimer.current);
		if (next) {
			// Radix opens on a click, a tap, Enter or Space.
			pinned.current = true;
		}
		setOpen(next);
	};

	const handleClick = (event: React.MouseEvent) => {
		if (open && !pinned.current) {
			// Already shown as a preview: keep it open instead of closing it.
			event.preventDefault();
			clearTimeout(closeTimer.current);
			pinned.current = true;
			contentRef.current?.focus();
		}
	};

	return (
		<Popover open={open} onOpenChange={handleOpenChange}>
			<PopoverTrigger asChild>
				<button
					ref={triggerRef}
					type="button"
					className={className}
					onMouseEnter={preview}
					onMouseLeave={closeSoon}
					onFocus={() => {
						if (!returningFocus.current) preview();
					}}
					onBlur={closeSoon}
					onClick={handleClick}
				>
					{children}
				</button>
			</PopoverTrigger>
			<PopoverContent
				ref={contentRef}
				aria-label={t("popoverLabel", { name: flatmate.username })}
				className="flex w-64 flex-col gap-2 text-sm text-gray-800"
				onMouseEnter={preview}
				onMouseLeave={closeSoon}
				onOpenAutoFocus={(event) => {
					// A preview leaves the focus where it is.
					if (!pinned.current) event.preventDefault();
				}}
				onCloseAutoFocus={(event) => {
					event.preventDefault();
					// Back to the name, only when the focus was in the popover: a
					// click somewhere else keeps the focus it gave.
					const active = document.activeElement;
					const wasInside =
						active === document.body || contentRef.current?.contains(active);
					if (pinned.current && wasInside) {
						returningFocus.current = true;
						triggerRef.current?.focus();
						returningFocus.current = false;
					}
					pinned.current = false;
				}}
			>
				<div className="flex flex-wrap items-center gap-2 font-bold">
					<Avatar
						src={avatarSrc(flatmate.avatar)}
						alt={t("avatarAlt", { name: flatmate.username })}
						style="w-8 h-8"
					/>
					{flatmate.username}
					<FlatmateStatusBadge flatmate={flatmate} withDate />
				</div>
				<FlatmateDetails flatmate={flatmate} />
				<Link
					href={`/flatmate/${flatmate.id}`}
					className="text-teal-700 underline"
				>
					{t("viewProfile")}
				</Link>
			</PopoverContent>
		</Popover>
	);
};

export default FlatmatePopover;
