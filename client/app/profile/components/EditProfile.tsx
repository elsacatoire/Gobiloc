"use client";

import { updateProfile } from "@/api/services/userService";
import { Button } from "@/app/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogTitle,
	DialogTrigger,
} from "@/app/components/ui/dialog";
import { Input } from "@/app/components/ui/input";
import { AVATARS, DEFAULT_AVATAR, avatarSrc } from "@/utils/avatar";
import { Pencil } from "lucide-react";
import type React from "react";
import { useState } from "react";
import Avatar from "./Avatar";

type EditUserProfileProps = {
	userId: number;
	initialName?: string;
	initialAvatar?: string;
	// Called once the server has saved the profile.
	onSaved: () => Promise<void> | void;
};

const EditUserProfile: React.FC<EditUserProfileProps> = ({
	userId,
	initialName,
	initialAvatar,
	onSaved,
}) => {
	const [open, setOpen] = useState(false);
	const [name, setName] = useState(initialName ?? "");
	const [avatar, setAvatar] = useState(initialAvatar ?? DEFAULT_AVATAR);
	const [error, setError] = useState<string | null>(null);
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
			setError("Le pseudo ne peut pas être vide.");
			return;
		}
		setError(null);
		setIsSaving(true);
		try {
			await updateProfile(userId, { username, avatar });
			await onSaved();
			setOpen(false);
		} catch (error) {
			setError(
				error instanceof Error
					? error.message
					: "Erreur lors de l'enregistrement du profil.",
			);
		} finally {
			setIsSaving(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogTrigger asChild>
				<button
					type="button"
					aria-label="Modifier le profil"
					// Above the user name, which overlaps this row on wide screens.
					className="relative z-10"
				>
					<Pencil color="teal" className="h-7 w-7" />
				</button>
			</DialogTrigger>
			<DialogContent>
				<DialogTitle>Modifier le profil</DialogTitle>
				<form onSubmit={handleSubmit}>
					<div className="flex flex-col gap-5">
						<fieldset className="flex flex-col gap-2 items-center">
							<legend className="block text-sm font-medium text-gray-700">
								Avatar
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
												alt={`Avatar ${key.replace("avatar", "")}`}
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
								Pseudo
							</label>
							<Input
								type="text"
								id="profile-name"
								value={name}
								maxLength={150}
								onChange={(e) => setName(e.target.value)}
							/>
						</div>
						{error && (
							<p className="text-red-500" role="alert">
								{error}
							</p>
						)}
						<div className="flex justify-end py-3">
							<Button type="submit" variant="secondary" disabled={isSaving}>
								{isSaving ? "Enregistrement..." : "Enregistrer"}
							</Button>
						</div>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
};

export default EditUserProfile;
