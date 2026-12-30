"use client";

import ErrorText from "@/app/components/common/ErrorText";
import PageContainer from "@/app/components/common/PageContainer";
import PageTitle from "@/app/components/common/PageTitle";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent, CardHeader } from "@/app/components/ui/card";
import { useAuth } from "@/utils/auth/useAuth";
import {
	codeFromHash,
	readPendingInvite,
	savePendingInvite,
} from "@/utils/invitation";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type React from "react";
import { useEffect, useState } from "react";

// Where an invitation link lands (`/join#<code>`). The page keeps the code for
// this tab and takes it out of the address bar, then sends the person where
// they can accept: the home page when they are logged in, the account pages
// otherwise. It never joins by itself: the person accepts on the home page.
const JoinPage: React.FC = () => {
	const t = useTranslations("home.joinLink");
	const tCommon = useTranslations("common");
	const router = useRouter();
	const { isReady, isAuthenticated, user } = useAuth();
	// Null until the address has been read; then whether it holds a code.
	const [hasCode, setHasCode] = useState<boolean | null>(null);

	useEffect(() => {
		const code = codeFromHash(window.location.hash);
		if (code) {
			savePendingInvite(code);
			// The code is a secret: not left in the address bar nor in a copy of it.
			window.history.replaceState(null, "", window.location.pathname);
		}
		// eslint-disable-next-line react-hooks/set-state-in-effect -- `window` does not exist while the server renders
		setHasCode(code !== null || readPendingInvite() !== null);
	}, []);

	const canAccept = Boolean(
		hasCode && isReady && isAuthenticated && !user?.flat_id,
	);

	useEffect(() => {
		if (canAccept) {
			router.replace("/");
		}
	}, [canAccept, router]);

	if (hasCode === null || !isReady || canAccept) {
		return <p>{tCommon("loading")}</p>;
	}

	return (
		<PageContainer width="text">
			<Card>
				<CardHeader>
					<PageTitle>{t("title")}</PageTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-4">
					{!hasCode ? (
						<ErrorText>{t("invalid")}</ErrorText>
					) : isAuthenticated ? (
						<>
							<p>{t("alreadyInFlat")}</p>
							<Button asChild className="self-start">
								<Link href="/">{t("home")}</Link>
							</Button>
						</>
					) : (
						<>
							<p>{t("anonymous")}</p>
							<div className="flex flex-col gap-2 sm:flex-row">
								<Button asChild className="w-full sm:w-auto" variant="cta">
									<Link href="/register">{t("register")}</Link>
								</Button>
								<Button asChild className="w-full sm:w-auto">
									<Link href="/login/user">{t("login")}</Link>
								</Button>
							</div>
						</>
					)}
				</CardContent>
			</Card>
		</PageContainer>
	);
};

export default JoinPage;
