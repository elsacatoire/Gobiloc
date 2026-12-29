"use client";

import { handleError } from "@/api/handleError";
import { updateProfile } from "@/api/services/userService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import FieldHint from "@/app/components/common/FieldHint";
import ProfileItemsFields from "@/app/components/profile/ProfileItemsFields";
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
import type { ErrorKey } from "@/i18n/errors";
import {
	type ProfileDetails,
	type ProfileItem,
	type UserStatus,
	type UserType,
	emptyProfileItems,
	userStatuses,
} from "@/types/UserType";
import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type React from "react";
import { useId, useState } from "react";

type Feedback = "saved" | "deleted";

const selectClass =
	"h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

const detailsOf = (user: UserType): ProfileDetails => ({
	gender: user.gender ?? emptyProfileItems.gender,
	gender_hidden: user.gender_hidden ?? emptyProfileItems.gender_hidden,
	pronouns: user.pronouns ?? emptyProfileItems.pronouns,
	pronouns_hidden: user.pronouns_hidden ?? emptyProfileItems.pronouns_hidden,
	diet: user.diet ?? emptyProfileItems.diet,
	diet_hidden: user.diet_hidden ?? emptyProfileItems.diet_hidden,
	allergens: user.allergens ?? emptyProfileItems.allergens,
	allergens_hidden: user.allergens_hidden ?? emptyProfileItems.allergens_hidden,
	status: user.status ?? null,
	away_until: user.away_until ?? null,
});

// What deleting an item sends: null, or an empty list.
const deleted = (item: ProfileItem): Partial<ProfileDetails> =>
	item === "allergens" ? { allergens: [] } : { [item]: null };

type ProfileDetailsCardProps = {
	userId: number;
	// The profile as the server has it.
	profile: UserType;
	// Called with the profile the server answers after a save or a deletion.
	onSaved?: (profile: UserType) => void;
};

// The optional data of the user's own profile: gender, pronouns, diet, food
// allergies and status. Each item can be filled, changed, deleted and hidden from the
// flatmates; nothing is preselected.
const ProfileDetailsCard: React.FC<ProfileDetailsCardProps> = ({
	userId,
	profile,
	onSaved,
}) => {
	const t = useTranslations("profile.details");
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

	// Not `useSubmit`: the buttons that delete one item send with it too.
	const send = async (
		changes: Partial<ProfileDetails>,
		done: Feedback,
	): Promise<void> => {
		setError(null);
		setFeedback(null);
		setIsSaving(true);
		try {
			const answer = await updateProfile(userId, changes);
			const next = detailsOf(answer);
			setSaved(next);
			// A deletion leaves the other fields of the form as they are.
			setForm((current) =>
				done === "saved"
					? next
					: { ...current, ...pick(next, Object.keys(changes)) },
			);
			setFeedback(done);
			if (onSaved) onSaved(answer);
		} catch (error) {
			setError(handleError(error));
		}
		setIsSaving(false);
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

	// Deletes one item at once, when the server has it.
	const deleteButton = (item: ProfileItem) => {
		const given =
			item === "allergens" ? saved.allergens.length > 0 : saved[item] !== null;
		return (
			given && (
				<Button
					type="button"
					variant="ghost"
					size="sm"
					disabled={isSaving}
					onClick={() => send(deleted(item), "deleted")}
				>
					<Trash2 aria-hidden="true" />
					{t("delete")}
				</Button>
			)
		);
	};

	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-base font-bold">{t("title")}</CardTitle>
				<CardDescription className="text-hint">{t("intro")}</CardDescription>
			</CardHeader>
			<CardContent>
				<form onSubmit={handleSubmit} className="flex flex-col gap-6">
					<ProfileItemsFields
						value={form}
						onChange={change}
						itemActions={deleteButton}
					/>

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
						<FieldHint id={`${id}-status-hint`}>{t("statusHint")}</FieldHint>
						{form.status === "away" && (
							<>
								<Label htmlFor={`${id}-away-until`}>
									{t("awayUntilLabel")}
								</Label>
								<Input
									type="date"
									id={`${id}-away-until`}
									aria-describedby={`${id}-away-until-hint`}
									value={form.away_until ?? ""}
									onChange={(event) =>
										change({ away_until: event.target.value || null })
									}
								/>
								<FieldHint id={`${id}-away-until-hint`}>
									{t("awayUntilHint")}
								</FieldHint>
							</>
						)}
					</div>

					<ErrorMessage error={error} />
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
