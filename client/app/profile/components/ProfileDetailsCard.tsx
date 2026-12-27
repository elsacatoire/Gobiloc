"use client";

import { handleError } from "@/api/handleError";
import { saveProfileDetails } from "@/api/services/userService";
import { Button } from "@/app/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@/app/components/ui/card";
import { Checkbox } from "@/app/components/ui/checkbox";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import type { ErrorKey } from "@/i18n/errors";
import {
	type Diet,
	type ProfileDetails,
	type UserStatus,
	type UserType,
	diets,
	userStatuses,
} from "@/types/UserType";
import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type React from "react";
import { useId, useState } from "react";

// The optional items a user can hide from their flatmates.
type Item = "gender" | "pronouns" | "diet";
type Feedback = "saved" | "deleted";

// Free texts are the user's own words, 50 characters at most in the API.
const TEXT_MAX_LENGTH = 50;

const selectClass =
	"h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

const detailsOf = (user: UserType): ProfileDetails => ({
	gender: user.gender ?? null,
	gender_hidden: user.gender_hidden ?? false,
	pronouns: user.pronouns ?? null,
	pronouns_hidden: user.pronouns_hidden ?? false,
	diet: user.diet ?? null,
	diet_hidden: user.diet_hidden ?? false,
	status: user.status ?? null,
	away_until: user.away_until ?? null,
});

type ProfileDetailsCardProps = {
	userId: number;
	// The profile as the server has it.
	profile: UserType;
	// Called with the profile the server answers after a save or a deletion.
	onSaved?: (profile: UserType) => void;
};

// The optional data of the user's own profile: gender, pronouns, diet and
// status. Each item can be filled, changed, deleted and hidden from the
// flatmates; nothing is preselected.
const ProfileDetailsCard: React.FC<ProfileDetailsCardProps> = ({
	userId,
	profile,
	onSaved,
}) => {
	const t = useTranslations("profile.details");
	const tErrors = useTranslations("errors");
	const id = useId();
	// What the server has, to know which items can be deleted.
	const [saved, setSaved] = useState<ProfileDetails>(() => detailsOf(profile));
	const [form, setForm] = useState<ProfileDetails>(() => detailsOf(profile));
	const [error, setError] = useState<ErrorKey | null>(null);
	const [feedback, setFeedback] = useState<Feedback | null>(null);
	const [isSaving, setIsSaving] = useState(false);

	const change = (changes: Partial<ProfileDetails>) => {
		setForm((current) => ({ ...current, ...changes }));
		setFeedback(null);
	};

	const send = async (
		changes: Partial<ProfileDetails>,
		done: Feedback,
	): Promise<void> => {
		setError(null);
		setFeedback(null);
		setIsSaving(true);
		try {
			const answer = await saveProfileDetails(userId, changes);
			const next = detailsOf(answer);
			setSaved(next);
			// A deletion leaves the other fields of the form as they are.
			setForm((current) =>
				done === "saved"
					? next
					: { ...current, ...pick(next, Object.keys(changes)) },
			);
			setFeedback(done);
			onSaved?.(answer);
		} catch (error) {
			setError(handleError(error));
		} finally {
			setIsSaving(false);
		}
	};

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		send(
			{
				...form,
				gender: form.gender?.trim() || null,
				pronouns: form.pronouns?.trim() || null,
				away_until: form.status === "away" ? form.away_until || null : null,
			},
			"saved",
		);
	};

	// The controls shared by the three items: hide it, delete it.
	const itemControls = (item: Item) => (
		<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
			<div className="flex items-center gap-2">
				<Checkbox
					id={`${id}-${item}-hidden`}
					checked={form[`${item}_hidden`]}
					onCheckedChange={(checked) =>
						change({ [`${item}_hidden`]: checked === true })
					}
				/>
				<Label htmlFor={`${id}-${item}-hidden`}>{t("hide")}</Label>
			</div>
			{saved[item] !== null && (
				<Button
					type="button"
					variant="ghost"
					size="sm"
					disabled={isSaving}
					onClick={() => send({ [item]: null }, "deleted")}
				>
					<Trash2 aria-hidden="true" />
					{t("delete")}
				</Button>
			)}
		</div>
	);

	const textItem = (item: "gender" | "pronouns", label: string) => (
		// biome-ignore lint/a11y/useSemanticElements: a fieldset needs a legend, and the label of the field already names the group
		<div
			role="group"
			aria-labelledby={`${id}-${item}-label`}
			className="flex flex-col gap-2"
		>
			<Label id={`${id}-${item}-label`} htmlFor={`${id}-${item}`}>
				{label}
			</Label>
			<Input
				type="text"
				id={`${id}-${item}`}
				value={form[item] ?? ""}
				maxLength={TEXT_MAX_LENGTH}
				autoComplete="off"
				onChange={(event) => change({ [item]: event.target.value })}
			/>
			{itemControls(item)}
		</div>
	);

	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-base font-bold">{t("title")}</CardTitle>
				<p className="text-sm text-gray-600">{t("intro")}</p>
			</CardHeader>
			<CardContent>
				<form onSubmit={handleSubmit} className="flex flex-col gap-6">
					{textItem("gender", t("genderLabel"))}
					{textItem("pronouns", t("pronounsLabel"))}

					{/* biome-ignore lint/a11y/useSemanticElements: same as the text items */}
					<div
						role="group"
						aria-labelledby={`${id}-diet-label`}
						className="flex flex-col gap-2"
					>
						<Label id={`${id}-diet-label`} htmlFor={`${id}-diet`}>
							{t("dietLabel")}
						</Label>
						<select
							id={`${id}-diet`}
							value={form.diet ?? ""}
							onChange={(event) =>
								change({ diet: (event.target.value || null) as Diet | null })
							}
							className={selectClass}
						>
							<option value="">{t("notGiven")}</option>
							{diets.map((diet) => (
								<option key={diet} value={diet}>
									{t(`diet.${diet}`)}
								</option>
							))}
						</select>
						{itemControls("diet")}
					</div>

					<div className="flex flex-col gap-2">
						<Label htmlFor={`${id}-status`}>{t("statusLabel")}</Label>
						<select
							id={`${id}-status`}
							value={form.status ?? ""}
							aria-describedby={`${id}-status-hint`}
							onChange={(event) =>
								change({
									status: (event.target.value || null) as UserStatus | null,
								})
							}
							className={selectClass}
						>
							<option value="">{t("status.none")}</option>
							{userStatuses.map((status) => (
								<option key={status} value={status}>
									{t(`status.${status}`)}
								</option>
							))}
						</select>
						<p id={`${id}-status-hint`} className="text-sm text-gray-600">
							{t("statusHint")}
						</p>
						{form.status === "away" && (
							<>
								<Label htmlFor={`${id}-away-until`}>
									{t("awayUntilLabel")}
								</Label>
								<Input
									type="date"
									id={`${id}-away-until`}
									value={form.away_until ?? ""}
									onChange={(event) =>
										change({ away_until: event.target.value || null })
									}
								/>
							</>
						)}
					</div>

					{error && (
						<p className="text-red-500" role="alert">
							{tErrors(error)}
						</p>
					)}
					<div className="flex flex-wrap items-center justify-end gap-4">
						{/* Always there, so that a screen reader says the text when it comes. */}
						<output className="text-sm text-teal-700">
							{feedback && t(feedback)}
						</output>
						<Button type="submit" variant="secondary" disabled={isSaving}>
							{isSaving ? t("saving") : t("save")}
						</Button>
					</div>
				</form>
			</CardContent>
		</Card>
	);
};

// The entries of `details` named in `keys`.
const pick = (details: ProfileDetails, keys: string[]) =>
	Object.fromEntries(
		Object.entries(details).filter(([key]) => keys.includes(key)),
	);

export default ProfileDetailsCard;
