"use client";

import FieldHint from "@/app/components/common/FieldHint";
import ProfileItemsFields from "@/app/components/profile/ProfileItemsFields";
import { LanguageSwitch } from "@/app/components/settings/LanguageSwitch";
import { WritingStyleSwitch } from "@/app/components/settings/WritingStyleSwitch";
import type { Locale, WritingStyle } from "@/i18n/config";
import type { ProfileItems } from "@/types/UserType";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import type React from "react";
import { useId } from "react";

type RegistrationOptionsProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	items: ProfileItems;
	onItemsChange: (changes: Partial<ProfileItems>) => void;
	// Called when the user changes a switch: only then is the choice saved in
	// the new account.
	onLanguageChosen: (locale: Locale) => void;
	onWritingStyleChosen: (writingStyle: WritingStyle) => void;
};

// The optional part of the registration form, closed at first: the language,
// the writing style and the optional items of the profile. The help text is
// always shown, so that it is read before the part is opened.
export const RegistrationOptions: React.FC<RegistrationOptionsProps> = ({
	open,
	onOpenChange,
	items,
	onItemsChange,
	onLanguageChosen,
	onWritingStyleChosen,
}) => {
	const t = useTranslations("auth.register.options");
	const id = useId();

	return (
		<div className="flex flex-col gap-2 rounded-md border border-slate-300 p-3">
			<button
				type="button"
				aria-expanded={open}
				aria-controls={`${id}-panel`}
				aria-describedby={`${id}-help`}
				className="flex w-full items-center justify-between gap-2 text-left text-sm font-semibold"
				onClick={() => onOpenChange(!open)}
			>
				{t("toggle")}
				<ChevronDown
					aria-hidden="true"
					className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
				/>
			</button>
			<FieldHint id={`${id}-help`}>{t("help")}</FieldHint>
			<div id={`${id}-panel`} hidden={!open}>
				{/* Not rendered while closed: nothing in it can take the focus. */}
				{open && (
					<div className="flex flex-col gap-6 pt-2">
						<div className="flex flex-col gap-2 text-sm">
							<LanguageSwitch onChosen={onLanguageChosen} />
							<WritingStyleSwitch onChosen={onWritingStyleChosen} />
							<FieldHint>{t("preferencesNote")}</FieldHint>
						</div>
						<ProfileItemsFields value={items} onChange={onItemsChange} />
					</div>
				)}
			</div>
		</div>
	);
};
