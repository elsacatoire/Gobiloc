"use client";

import { handleError } from "@/api/handleError";
import {
	budgetsQuery,
	currentUserQuery,
	flatKey,
	flatshareQuery,
} from "@/api/queries";
import { leaveFlat } from "@/api/services/flatService";
import { deleteAccount } from "@/api/services/userService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import PageContainer from "@/app/components/common/PageContainer";
import PageStatus from "@/app/components/common/PageStatus";
import SectionTitle from "@/app/components/common/SectionTitle";
import TextLink from "@/app/components/common/TextLink";
import InviteCode from "@/app/components/flat/InviteCode";
import JoinFlatCard from "@/app/components/flat/JoinFlatCard";
import GobilocDescriptionLink from "@/app/components/links/GobilocDescriptionLink";
import UsefulLinks from "@/app/components/links/UsefulLinks";
import InstallHelp from "@/app/components/settings/InstallHelp";
import LanguageSwitch from "@/app/components/settings/LanguageSwitch";
import ThemeSwitch from "@/app/components/settings/ThemeSwitch";
import WritingStyleSwitch from "@/app/components/settings/WritingStyleSwitch";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent, CardHeader } from "@/app/components/ui/card";
import { type Question, useConfirm } from "@/context/ConfirmProvider";
import type { ErrorKey } from "@/i18n/errors";
import type { User } from "@/types/user";
import { useAuth } from "@/utils/auth/useAuth";
import withAuth from "@/utils/auth/withAuth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleAlertIcon, LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import ChangePassword from "./components/ChangePassword";
import OwedBeforeLeaving from "./components/OwedBeforeLeaving";
import ProfileDetailsCard from "./components/ProfileDetailsCard";
import ProfileSuggestionCard from "./components/ProfileSuggestionCard";
import UserProfileCard from "./components/UserProfileCard";

const ProfilePage = () => {
	const t = useTranslations("profile");
	const confirm = useConfirm();
	const tConfirm = useTranslations("common.confirm");
	const [inviteCode, setInviteCode] = useState<string | null>(null);
	const [actionError, setActionError] = useState<ErrorKey | null>(null);
	const { user, logoutUser, updateUser } = useAuth();
	const router = useRouter();
	const queryClient = useQueryClient();
	// The page is behind withAuth: there is always a user here.
	const {
		data: currentUser,
		isLoading,
		error,
	} = useQuery({ ...currentUserQuery(), enabled: Boolean(user) });

	// The flatmates read a part of the account with the flat: the next page that shows it asks
	// again.
	const handleProfileSaved = (saved: User) => {
		queryClient.setQueryData(currentUserQuery().queryKey, saved);
		updateUser({ username: saved.username, avatar: saved.avatar });
		void queryClient.invalidateQueries({
			queryKey: flatshareQuery(user?.flat_id).queryKey,
			refetchType: "none",
		});
	};

	const handleLogOut = () => {
		router.push("/login");
		logoutUser();
	};

	// Reading the budgets can take a moment: a second click then asks nothing more.
	const isReadingAccounts = useRef(false);
	const askBeforeLeaving = async (question: Question): Promise<boolean> => {
		if (!user?.flat_id) return confirm(question);
		if (isReadingAccounts.current) return false;
		isReadingAccounts.current = true;
		// A failure does not keep anyone in the flat: the question says it does not know.
		const accounts = await Promise.all([
			queryClient.query(flatshareQuery(user.flat_id)),
			queryClient.query(budgetsQuery(user.flat_id)),
		]).then(
			([flat, budgets]) => ({ flat, budgets }),
			() => null,
		);
		isReadingAccounts.current = false;
		return confirm({
			...question,
			details: <OwedBeforeLeaving userId={user.user_id} accounts={accounts} />,
		});
	};

	const handleLeaveFlat = async () => {
		if (
			!(await askBeforeLeaving({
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
			!(await askBeforeLeaving({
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
		<PageContainer>
			<PageStatus error={error} />
			<UserProfileCard
				username={currentUser.username}
				email={currentUser.email}
				avatar={currentUser.avatar}
				onProfileSaved={handleProfileSaved}
				joinedDate={currentUser.date_joined}
			/>
			<section className="flex flex-col gap-4 md:gap-6">
				{user && (
					<ProfileDetailsCard
						userId={user.user_id}
						profile={currentUser}
						onSaved={handleProfileSaved}
					/>
				)}
				<ProfileSuggestionCard />
				<ErrorMessage error={actionError} />
				{!user?.flat_id ? (
					<JoinFlatCard inviteCode={inviteCode} setInviteCode={setInviteCode} />
				) : (
					<Card>
						<CardHeader>
							<SectionTitle>{t("flat.title")}</SectionTitle>
						</CardHeader>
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
						<ThemeSwitch className="justify-center" />
					</CardContent>
				</Card>

				<InstallHelp />

				<Card>
					<CardHeader>
						<SectionTitle>{t("account.title")}</SectionTitle>
					</CardHeader>
					<CardContent className="flex flex-col gap-4">
						{user && (
							<ChangePassword userId={user.user_id} email={currentUser.email} />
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
		</PageContainer>
	);
};

export default withAuth(ProfilePage);
