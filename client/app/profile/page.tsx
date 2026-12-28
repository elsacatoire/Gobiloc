"use client";

import { handleError } from "@/api/handleError";
import { leaveFlat } from "@/api/services/flatService";
import { deleteAccount, fetchCurrentUser } from "@/api/services/userService";
import { LanguageSwitch } from "@/app/components/customsComponents/settings/LanguageSwitch";
import { WritingStyleSwitch } from "@/app/components/customsComponents/settings/WritingStyleSwitch";
import AuthContext from "@/context/AuthContext";
import type { ErrorKey } from "@/i18n/errors";
import isAuth from "@/utils/auth/isAuth";
import { CircleAlertIcon, LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type React from "react";
import { useContext, useEffect, useRef, useState } from "react";
import type { UserType } from "../../types/UserType";
import { useAuth } from "../../utils/auth/useAuth";
import InviteCode from "../components/customsComponents/home/InviteCode";
import JoinFlatCard from "../components/customsComponents/home/JoinFlatCard";
import GobilocDescriptionLink from "../components/customsComponents/links/GobilocDescriptionLink";
import UsefulLinks from "../components/customsComponents/links/UsefulLinks";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader } from "../components/ui/card";
import ProfileDetailsCard from "./components/ProfileDetailsCard";
import ProfileSuggestionCard from "./components/ProfileSuggestionCard";
import UserProfileCard from "./components/UserProfileCard";

const ProfilePage: React.FC = () => {
	const t = useTranslations("profile");
	const tCommon = useTranslations("common");
	const tErrors = useTranslations("errors");
	const [error, setError] = useState<ErrorKey | null>(null);
	const [isLoading, setLoading] = useState(true);
	const [inviteCode, setInviteCode] = useState<string | null>(null);
	const [currentUser, setCurrentUser] = useState<UserType | null>(null);
	const [actionError, setActionError] = useState<ErrorKey | null>(null);
	const { user, refreshUserData } = useAuth();
	const { logoutUser } = useContext(AuthContext);
	const router = useRouter();
	const didMountRef = useRef(false);

	/* ----- GET user data ----- */
	useEffect(() => {
		// The page is behind isAuth: there is always a user here.
		if (!user) return;
		if (didMountRef.current) return;
		didMountRef.current = true;
		const getCurrentUser = async () => {
			try {
				const data = await fetchCurrentUser();
				if (Array.isArray(data)) {
					setCurrentUser(data[0]);
				} else {
					setError("invalidData");
				}
			} catch (error) {
				setError(handleError(error));
			} finally {
				setLoading(false);
			}
		};
		getCurrentUser();
	}, [user]);

	// After an edit: read the profile again, here and in the session.
	const reloadProfile = async () => {
		const data = await fetchCurrentUser();
		setCurrentUser(data[0]);
		await refreshUserData();
	};

	const handleLogOut = () => {
		router.push("/login");
		logoutUser();
	};

	const handleLeaveFlat = async () => {
		if (!window.confirm(t("confirmLeaveFlat"))) {
			return;
		}
		setActionError(null);
		try {
			await leaveFlat();
			await refreshUserData();
		} catch (error) {
			setActionError(handleError(error));
		}
	};

	const handleDeleteAccount = async () => {
		if (!user) return;
		if (!window.confirm(t("confirmDeleteAccount"))) {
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

	if (isLoading) {
		return <p>{tCommon("loading")}</p>;
	}

	if (error) {
		return <p>{tCommon("errorMessage", { message: tErrors(error) })}</p>;
	}

	return (
		<div>
			<div className="flex flex-col gap-4 md:gap-8 md:max-w-4xl md:m-auto">
				<UserProfileCard
					username={currentUser?.username}
					email={currentUser?.email}
					avatar={currentUser?.avatar}
					onProfileSaved={reloadProfile}
					joinedDate={currentUser?.date_joined}
				/>
				<section className="flex flex-col gap-4 md:gap-8">
					{user && currentUser && (
						<ProfileDetailsCard userId={user.user_id} profile={currentUser} />
					)}
					<ProfileSuggestionCard />
					{actionError && (
						<p className="text-red-500" role="alert">
							{tErrors(actionError)}
						</p>
					)}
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

					<Card>
						<CardHeader className="font-bold">{t("account.title")}</CardHeader>
						<CardContent>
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
						<GobilocDescriptionLink />
						<Link
							href={"/gobiloc/conformity"}
							className="text-orange-700 visited:text-orange-800 underline  text-center"
						>
							{t("conformityLink")}
						</Link>
					</div>
				</section>
			</div>
			<div className="h-5" />
		</div>
	);
};

export default isAuth(ProfilePage);
