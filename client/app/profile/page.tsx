"use client";

import { handleError } from "@/api/handleError";
import { currentUserQuery, flatKey, flatshareQuery } from "@/api/queries";
import { leaveFlat } from "@/api/services/flatService";
import { deleteAccount } from "@/api/services/userService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import PageStatus from "@/app/components/common/PageStatus";
import TextLink from "@/app/components/common/TextLink";
import InviteCode from "@/app/components/flat/InviteCode";
import JoinFlatCard from "@/app/components/flat/JoinFlatCard";
import GobilocDescriptionLink from "@/app/components/links/GobilocDescriptionLink";
import UsefulLinks from "@/app/components/links/UsefulLinks";
import InstallHelp from "@/app/components/settings/InstallHelp";
import { LanguageSwitch } from "@/app/components/settings/LanguageSwitch";
import { WritingStyleSwitch } from "@/app/components/settings/WritingStyleSwitch";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent, CardHeader } from "@/app/components/ui/card";
import { useConfirm } from "@/context/ConfirmProvider";
import type { ErrorKey } from "@/i18n/errors";
import type { UserType } from "@/types/UserType";
import isAuth from "@/utils/auth/isAuth";
import { useAuth } from "@/utils/auth/useAuth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleAlertIcon, LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import type React from "react";
import { useState } from "react";
import ChangePassword from "./components/ChangePassword";
import ProfileDetailsCard from "./components/ProfileDetailsCard";
import ProfileSuggestionCard from "./components/ProfileSuggestionCard";
import UserProfileCard from "./components/UserProfileCard";

const ProfilePage: React.FC = () => {
	const t = useTranslations("profile");
	const confirm = useConfirm();
	const tConfirm = useTranslations("common.confirm");
	const [inviteCode, setInviteCode] = useState<string | null>(null);
	const [actionError, setActionError] = useState<ErrorKey | null>(null);
	const { user, logoutUser, updateUser } = useAuth();
	const router = useRouter();
	const queryClient = useQueryClient();
	// The page is behind isAuth: there is always a user here.
	const {
		data: currentUser,
		isLoading,
		error,
	} = useQuery({ ...currentUserQuery(), enabled: Boolean(user) });

	// After an edit: the account the API answered goes in the page and in the
	// session. The flatmates read a part of it with the flat, which is asked
	// again by the next page that shows it.
	const onProfileSaved = (saved: UserType) => {
		queryClient.setQueryData(currentUserQuery().queryKey, saved);
		updateUser({ username: saved.username, avatar: saved.avatar });
		queryClient.invalidateQueries({
			queryKey: flatshareQuery(user?.flat_id).queryKey,
			refetchType: "none",
		});
	};

	const handleLogOut = () => {
		router.push("/login");
		logoutUser();
	};

	const handleLeaveFlat = async () => {
		if (
			!(await confirm({
				title: t("confirmLeaveFlat.title"),
				text: t("confirmLeaveFlat.text"),
				action: tConfirm("leave"),
			}))
		) {
			return;
		}
		const leftFlat = flatKey(user?.flat_id);
		setActionError(null);
		try {
			await leaveFlat();
			updateUser({ flat_id: null });
			// The data of the flat is no longer theirs to see.
			queryClient.removeQueries({ queryKey: leftFlat });
		} catch (error) {
			setActionError(handleError(error));
		}
	};

	const handleDeleteAccount = async () => {
		if (!user) return;
		if (
			!(await confirm({
				title: t("confirmDeleteAccount.title"),
				text: t("confirmDeleteAccount.text"),
				action: tConfirm("delete"),
			}))
		) {
			return;
		}
		setActionError(null);
		try {
			await deleteAccount(user.user_id);
			logoutUser();
		} catch (error) {
			setActionError(handleError(error));
		}
	};

	if (!currentUser) {
		return <PageStatus isLoading={isLoading} error={error} />;
	}

	return (
		<div>
			<div className="flex flex-col gap-4 md:gap-8 md:max-w-4xl md:m-auto">
				<PageStatus error={error} />
				<UserProfileCard
					username={currentUser.username}
					email={currentUser.email}
					avatar={currentUser.avatar}
					onProfileSaved={onProfileSaved}
					joinedDate={currentUser.date_joined}
				/>
				<section className="flex flex-col gap-4 md:gap-8">
					{user && (
						<ProfileDetailsCard
							userId={user.user_id}
							profile={currentUser}
							onSaved={onProfileSaved}
						/>
					)}
					<ProfileSuggestionCard />
					<ErrorMessage error={actionError} />
					{!user?.flat_id ? (
						<JoinFlatCard
							inviteCode={inviteCode}
							setInviteCode={setInviteCode}
						/>
					) : (
						<Card>
							<CardHeader className="font-bold">{t("flat.title")}</CardHeader>
							<CardContent className="flex flex-col md:flex-row justify-center gap-4 md:gap-8">
								<InviteCode className="w-full md:w-1/2" />
								<Button
									className="w-full md:w-1/2"
									variant={"destructive"}
									onClick={handleLeaveFlat}
								>
									<CircleAlertIcon className="min-w-10" />
									{t("flat.leave")}
								</Button>
							</CardContent>
						</Card>
					)}

					<Card>
						<CardContent className="flex flex-col gap-3 p-6">
							<LanguageSwitch className="justify-center" />
							<WritingStyleSwitch className="justify-center" />
						</CardContent>
					</Card>

					<InstallHelp />

					<Card>
						<CardHeader className="font-bold">{t("account.title")}</CardHeader>
						<CardContent className="flex flex-col gap-4">
							{user && (
								<ChangePassword
									userId={user.user_id}
									email={currentUser.email}
								/>
							)}
							<div className="flex flex-col md:flex-row justify-center gap-4 md:gap-8">
								<Button
									className="w-full md:w-1/2"
									variant={"destructive"}
									onClick={() => handleLogOut()}
								>
									<LogOut className="min-w-10" />
									{t("account.logout")}
								</Button>
								<Button
									className="w-full md:w-1/2"
									variant={"secondary"}
									onClick={handleDeleteAccount}
								>
									<CircleAlertIcon className="min-w-10" />
									{t("account.delete")}
								</Button>
							</div>
						</CardContent>
					</Card>
					<div className="md:hidden">
						<UsefulLinks />
						<div className="mt-2 flex flex-wrap justify-between gap-2">
							<GobilocDescriptionLink />
							<TextLink href="/gobiloc/conformity">
								{t("conformityLink")}
							</TextLink>
						</div>
					</div>
				</section>
			</div>
			<div className="h-5" />
		</div>
	);
};

export default isAuth(ProfilePage);
