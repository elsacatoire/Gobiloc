"use client";

import FieldHint from "@/app/components/common/FieldHint";
import { Checkbox } from "@/app/components/ui/checkbox";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import {
	type Allergen,
	type Diet,
	type ProfileItem,
	type ProfileItems,
	allergens,
	diets,
} from "@/types/UserType";
import { useTranslations } from "next-intl";
import type React from "react";
import { useId } from "react";

// Free texts are the user's own words, 50 characters at most in the API.
const TEXT_MAX_LENGTH = 50;

// What the catalogs suggest for the two free texts, in each language. The
// user can pick one or type anything else: the text itself is what is saved.
const genderSuggestions = [
	"woman",
	"man",
	"nonBinary",
	"genderfluid",
	"agender",
] as const;
const pronounsSuggestions = ["she", "he", "they", "sheThey", "heThey"] as const;

const selectClass =
	"h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm";

type ProfileItemsFieldsProps = {
	value: ProfileItems;
	onChange: (changes: Partial<ProfileItems>) => void;
	// Extra controls of an item, next to its "hide" checkbox (a delete button).
	itemActions?: (item: ProfileItem) => React.ReactNode;
};

// The fields of the optional items a user can hide from their flatmates:
// gender, pronouns, diet and food allergies. Each one has its "hide" checkbox
// and a line that says what the flatmates see. Nothing is preselected. Used by
// the profile page and by the registration form.
const ProfileItemsFields: React.FC<ProfileItemsFieldsProps> = ({
	value,
	onChange,
	itemActions,
}) => {
	const t = useTranslations("profile.details");
	const tAllergen = useTranslations("profile.allergen");
	const id = useId();

	// The controls shared by the items: hide it, and what that means.
	const itemControls = (item: ProfileItem) => {
		const hiddenField = `${item}_hidden` as const;
		const hidden = value[hiddenField];
		return (
			<>
				<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
					<div className="flex items-center gap-2">
						<Checkbox
							id={`${id}-${item}-hidden`}
							checked={hidden}
							aria-describedby={`${id}-${item}-visibility`}
							onCheckedChange={(checked) =>
								onChange({ [hiddenField]: checked === true })
							}
						/>
						<Label htmlFor={`${id}-${item}-hidden`}>{t("hide")}</Label>
					</div>
					{itemActions?.(item)}
				</div>
				<FieldHint id={`${id}-${item}-visibility`}>
					{hidden ? t("hiddenNote") : t("visibleNote")}
				</FieldHint>
			</>
		);
	};

	const textItem = (
		item: "gender" | "pronouns",
		label: string,
		suggestions: string[],
	) => (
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
				value={value[item] ?? ""}
				maxLength={TEXT_MAX_LENGTH}
				autoComplete="off"
				list={`${id}-${item}-suggestions`}
				aria-describedby={`${id}-free-text-hint`}
				onChange={(event) => onChange({ [item]: event.target.value })}
			/>
			<datalist id={`${id}-${item}-suggestions`}>
				{suggestions.map((suggestion) => (
					<option key={suggestion} value={suggestion} />
				))}
			</datalist>
			{itemControls(item)}
		</div>
	);

	const toggleAllergen = (allergen: Allergen, checked: boolean) =>
		onChange({
			// Kept in the order of the list, like the API does.
			allergens: allergens.filter((code) =>
				code === allergen ? checked : value.allergens.includes(code),
			),
		});

	return (
		<>
			<FieldHint id={`${id}-free-text-hint`}>{t("freeTextHint")}</FieldHint>
			{textItem(
				"gender",
				t("genderLabel"),
				genderSuggestions.map((key) => t(`genderSuggestions.${key}`)),
			)}
			{textItem(
				"pronouns",
				t("pronounsLabel"),
				pronounsSuggestions.map((key) => t(`pronounsSuggestions.${key}`)),
			)}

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
					value={value.diet ?? ""}
					onChange={(event) =>
						onChange({ diet: (event.target.value || null) as Diet | null })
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

			<fieldset className="flex flex-col gap-2">
				<legend className="mb-2 text-sm font-medium leading-none">
					{t("allergensLabel")}
				</legend>
				<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
					{allergens.map((allergen) => (
						<div key={allergen} className="flex items-center gap-2">
							<Checkbox
								id={`${id}-allergen-${allergen}`}
								checked={value.allergens.includes(allergen)}
								onCheckedChange={(checked) =>
									toggleAllergen(allergen, checked === true)
								}
							/>
							<Label
								htmlFor={`${id}-allergen-${allergen}`}
								className="font-normal"
							>
								{tAllergen(allergen)}
							</Label>
						</div>
					))}
				</div>
				{/* Set apart from the list above: it is not one more allergen. */}
				<div className="mt-1 flex flex-col gap-2 border-t border-slate-200 pt-2">
					{itemControls("allergens")}
				</div>
			</fieldset>
		</>
	);
};

export default ProfileItemsFields;
