"use client";

import { handleError } from "@/api/handleError";
import { updateProfile } from "@/api/services/userService";
import { AppDialogContent } from "@/app/components/customsComponents/common/AppDialogContent";
import ErrorMessage from "@/app/components/customsComponents/common/ErrorMessage";
import { Button } from "@/app/components/ui/button";
import { Dialog, DialogTitle, DialogTrigger } from "@/app/components/ui/dialog";
import { Input } from "@/app/components/ui/input";
import type { ErrorKey } from "@/i18n/errors";
import type { UserType } from "@/types/UserType";
import { AVATARS, DEFAULT_AVATAR, avatarSrc } from "@/utils/avatar";
import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import type React from "react";
import { useState } from "react";
import Avatar from "./Avatar";

type EditUserProfileProps = {
	userId: number;
	initialName?: string;
	initialAvatar?: string;
	// Called with the profile the API answers once it has saved it.
	onSaved: (saved: UserType) => void;
};

const EditUserProfile: React.FC<EditUserProfileProps> = ({
	userId,
	initialName,
	initialAvatar,
	onSaved,
}) => {
	const t = useTranslations("profile.edit");
	const [open, setOpen] = useState(false);
	const [name, setName] = useState(initialName ?? "");
	const [avatar, setAvatar] = useState(initialAvatar ?? DEFAULT_AVATAR);
	const [error, setError] = useState<ErrorKey | null>(null);
	const [isSaving, setIsSaving] = useState(false);

	const handleOpenChange = (next: boolean) => {
		if (next) {
			// Start from the saved values each time the dialog opens.
			setName(initialName ?? "");
			setAvatar(initialAvatar ?? DEFAULT_AVATAR);
			setError(null);
		}
		setOpen(next);
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		const username = name.trim();
		if (!username) {
			setError("profileUsernameRequired");
			return;
		}
		setError(null);
		setIsSaving(true);
		try {
			onSaved(await updateProfile(userId, { username, avatar }));
			setOpen(false);
		} catch (error) {
			setError(handleError(error));
		} finally {
			setIsSaving(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogTrigger asChild>
				<button
					type="button"
					aria-label={t("open")}
					// Above the user name, which overlaps this row on wide screens.
					className="relative z-10"
				>
					<Pencil color="teal" className="h-7 w-7" />
				</button>
			</DialogTrigger>
			<AppDialogContent>
				<DialogTitle>{t("title")}</DialogTitle>
				<form onSubmit={handleSubmit}>
					<div className="flex flex-col gap-5">
						<fieldset className="flex flex-col gap-2 items-center">
							<legend className="block text-sm font-medium text-gray-700">
								{t("avatarLegend")}
							</legend>
							<div className="flex gap-4">
								{Object.keys(AVATARS).map((key) => (
									<label key={key} className="cursor-pointer">
										<input
											type="radio"
											name="avatar"
											value={key}
											checked={avatar === key}
											onChange={() => setAvatar(key)}
											className="sr-only peer"
										/>
										<span className="block rounded-full border-4 border-transparent peer-checked:border-teal-600 peer-focus-visible:ring-2">
											<Avatar
												src={avatarSrc(key)}
												alt={t("avatarOption", {
													number: key.replace("avatar", ""),
												})}
												style="w-20 h-20"
											/>
										</span>
									</label>
								))}
							</div>
						</fieldset>
						<div className="flex flex-col gap-2">
							<label
								htmlFor="profile-name"
								className="block text-sm font-medium text-gray-700"
							>
								{t("nameLabel")}
							</label>
							<Input
								type="text"
								id="profile-name"
								value={name}
								maxLength={150}
								onChange={(e) => setName(e.target.value)}
							/>
						</div>
						<ErrorMessage error={error} />
						<div className="flex justify-end py-3">
							<Button type="submit" variant="secondary" disabled={isSaving}>
								{isSaving ? t("saving") : t("save")}
							</Button>
						</div>
					</div>
				</form>
			</AppDialogContent>
		</Dialog>
	);
};

export default EditUserProfile;
