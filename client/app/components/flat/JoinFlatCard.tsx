"use client";

import { handleError } from "@/api/handleError";
import { flatshareQuery } from "@/api/queries";
import { acceptFlatInvite } from "@/api/services/flatInviteService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent, CardHeader } from "@/app/components/ui/card";
import { Input } from "@/app/components/ui/input";
import type { ErrorKey } from "@/i18n/errors";
import { useAuth } from "@/utils/auth/useAuth";
import { clearPendingInvite } from "@/utils/invitation";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";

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
	const { updateUser } = useAuth();
	const queryClient = useQueryClient();
	const [error, setError] = useState<ErrorKey | null>(null);
	const [isLoading, setIsLoading] = useState(false);

	const joinFlat = async (event: React.FormEvent) => {
		event.preventDefault();
		if (inviteCode) {
			setIsLoading(true);
			try {
				const code = { invitation_code: inviteCode };
				const flat = await acceptFlatInvite(code);
				clearPendingInvite();
				// The home page shows the flat without asking for it again.
				queryClient.setQueryData(flatshareQuery(flat.id).queryKey, flat);
				updateUser({ flat_id: flat.id });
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
						onChange={(e) => setInviteCode(e.target.value)}
					/>
					<ErrorMessage error={error} />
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
