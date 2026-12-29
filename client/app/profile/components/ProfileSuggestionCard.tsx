"use client";

import { sendProfileSuggestion } from "@/api/services/profileSuggestionService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import { Button } from "@/app/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/app/components/ui/card";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import type { Locale } from "@/i18n/config";
import { AppError } from "@/i18n/errors";
import {
	SUGGESTION_TEXT_MAX_LENGTH,
	type SuggestionKind,
	suggestionKinds,
} from "@/types/ProfileSuggestionType";
import { useSubmit } from "@/utils/useSubmit";
import { useLocale, useTranslations } from "next-intl";
import type React from "react";
import { useId, useState } from "react";

const selectClass =
	"h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

// The suggestion box of the profile: the user asks the team for a diet, a
// food allergy, a gender or pronouns that the lists do not offer. Sending one
// changes nothing in the profile; the team reads it later.
const ProfileSuggestionCard: React.FC = () => {
	const t = useTranslations("profile.suggestion");
	const locale = useLocale() as Locale;
	const id = useId();
	// Nothing is preselected.
	const [kind, setKind] = useState<SuggestionKind | "">("");
	const [text, setText] = useState("");
	const [isSent, setIsSent] = useState(false);

	const { submit, isSending, error } = useSubmit({
		read: () => {
			setIsSent(false);
			const trimmed = text.trim();
			if (!kind || !trimmed) throw new AppError("suggestionIncomplete");
			return { kind, text: trimmed, language: locale };
		},
		send: async (suggestion) => {
			await sendProfileSuggestion(suggestion);
			setIsSent(true);
			setKind("");
			setText("");
		},
	});

	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-base font-bold">{t("title")}</CardTitle>
				<CardDescription className="text-hint">{t("intro")}</CardDescription>
			</CardHeader>
			<CardContent>
				<form onSubmit={submit} className="flex flex-col gap-4">
					<div className="flex flex-col gap-2">
						<Label htmlFor={`${id}-kind`}>{t("kindLabel")}</Label>
						<select
							id={`${id}-kind`}
							value={kind}
							onChange={(event) => {
								setKind(event.target.value as SuggestionKind | "");
								setIsSent(false);
							}}
							className={selectClass}
						>
							<option value="">{t("kindPlaceholder")}</option>
							{suggestionKinds.map((option) => (
								<option key={option} value={option}>
									{t(`kind.${option}`)}
								</option>
							))}
						</select>
					</div>
					<div className="flex flex-col gap-2">
						<Label htmlFor={`${id}-text`}>{t("textLabel")}</Label>
						<Input
							type="text"
							id={`${id}-text`}
							value={text}
							maxLength={SUGGESTION_TEXT_MAX_LENGTH}
							autoComplete="off"
							onChange={(event) => {
								setText(event.target.value);
								setIsSent(false);
							}}
						/>
					</div>
					<ErrorMessage error={error} />
					<div className="flex flex-wrap items-center justify-end gap-4">
						{/* Always there, so that a screen reader says the text when it comes. */}
						<output className="text-sm text-teal-700">
							{isSent && t("sent")}
						</output>
						<Button type="submit" variant="secondary" disabled={isSending}>
							{isSending ? t("sending") : t("submit")}
						</Button>
					</div>
				</form>
			</CardContent>
		</Card>
	);
};

export default ProfileSuggestionCard;
