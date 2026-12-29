"use client";

import Avatar from "@/app/components/common/Avatar";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@/app/components/ui/card";
import type { Locale } from "@/i18n/config";
import type { UserType } from "@/types/UserType";
import { useAuth } from "@/utils/auth/useAuth";
import { avatarSrc } from "@/utils/avatar";
import { type Locale as DateFnsLocale, formatDistanceToNow } from "date-fns";
import { enGB, fr } from "date-fns/locale";
import { AtSign, Atom } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type React from "react";
import EditUserProfile from "./EditProfile";
import FlatshareDetails from "./FlatshareDetails";

// The date-fns locale of each language, for "joined 3 months ago".
const dateFnsLocales: Record<Locale, DateFnsLocale> = { fr, en: enGB };

type UserProfileProps = {
	username?: string;
	email?: string;
	avatar?: string;
	joinedDate?: string;
	// Called with the profile the API answers after it was saved.
	onProfileSaved: (saved: UserType) => void;
};

const UserProfileCard: React.FC<UserProfileProps> = ({
	username,
	avatar,
	email: mail,
	joinedDate,
	onProfileSaved,
}) => {
	const t = useTranslations("profile.card");
	const locale = useLocale();
	const { user } = useAuth();

	const joinedSince = joinedDate
		? formatDistanceToNow(joinedDate, {
				addSuffix: true,
				locale: dateFnsLocales[locale],
			})
		: "";

	return (
		<div className="flex items-center justify-center">
			<Card className="flex flex-col gap-5 w-full max-w-md md:max-w-4xl bg-white shadow-lg rounded-lg">
				<CardHeader className="flex gap-5">
					<div className="flex flex-row justify-between items-center">
						<Avatar
							src={avatarSrc(avatar)}
							alt={t("avatarAlt", { username: username ?? "" })}
							className="w-20 md:w-32 h-20 md:h-32"
						/>
						<div className="p-4">
							{user && (
								<EditUserProfile
									userId={user.user_id}
									initialName={username}
									initialAvatar={avatar}
									onSaved={onProfileSaved}
								/>
							)}
						</div>
					</div>
					<div>
						<CardTitle className="text-center text-2xl font-semibold md:-mt-28">
							{username}
						</CardTitle>
						<p className="text-center text-gray-600">@{username}</p>
					</div>
				</CardHeader>
				<CardContent className="flex flex-col gap-3">
					<div className="flex items-center">
						<AtSign className="min-w-10" />
						<p>{t("email", { email: mail ?? "" })}</p>
					</div>
					<div className="flex items-center">
						<Atom className="min-w-10" />
						<p className="text-teal-700 text-pretty">
							{t("joined", { since: joinedSince })}
						</p>
					</div>
					{user?.flat_id && <FlatshareDetails />}
				</CardContent>
			</Card>
		</div>
	);
};

export default UserProfileCard;
