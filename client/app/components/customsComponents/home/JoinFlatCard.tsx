"use client";

import { handleError } from "@/api/handleError";
import { acceptFlatInvite } from "@/api/services/flatInviteService";
import type { ErrorKey } from "@/i18n/errors";
import { useAuth } from "@/utils/auth/useAuth";
import { clearPendingInvite } from "@/utils/invitation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "../../ui/button";
import { Card, CardContent, CardHeader } from "../../ui/card";
import { Input } from "../../ui/input";

type JoinFlatCardProps = {
	inviteCode: string | null;
	setInviteCode: (value: string) => void;
	// True when the code comes from an invitation link the person opened.
	fromLink?: boolean;
};

const JoinFlatCard: React.FC<JoinFlatCardProps> = ({
	inviteCode,
	setInviteCode,
	fromLink = false,
}) => {
	const t = useTranslations("home.joinFlat");
	const tCommon = useTranslations("common");
	const tErrors = useTranslations("errors");
	const { refreshUserData } = useAuth();
	const [error, setError] = useState<ErrorKey | null>(null);
	const [isLoading, setIsLoading] = useState(false);

	const joinFlat = async (event: React.FormEvent) => {
		event.preventDefault();
		if (inviteCode) {
			setIsLoading(true);
			try {
				const code = { invitation_code: inviteCode };
				await acceptFlatInvite(code);
				clearPendingInvite();
				await refreshUserData();
				setIsLoading(false);
			} catch (error) {
				setError(handleError(error));
				setIsLoading(false);
			}
		}
	};

	return (
		<Card className="w-full">
			<CardHeader className="font-bold">{t("title")}</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<p className="italic">{fromLink ? t("fromLink") : t("hint")}</p>
				<form className="flex flex-col gap-2">
					<Input
						type="text"
						aria-label={t("codeLabel")}
						placeholder={t("codePlaceholder")}
						value={inviteCode ?? ""}
						className="border border-slate-500"
						onChange={(e) => setInviteCode(e.target.value)}
					/>
					{error && (
						<p className="text-red-500" role="alert">
							{tErrors(error)}
						</p>
					)}
					<Button
						className="w-full"
						type="submit"
						onClick={joinFlat}
						disabled={isLoading}
					>
						{isLoading ? tCommon("loading") : t("submit")}
					</Button>
					{isLoading && <p className="text-blue-500">{t("inProgress")}</p>}
				</form>
			</CardContent>
		</Card>
	);
};

export default JoinFlatCard;
