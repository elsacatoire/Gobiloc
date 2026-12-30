"use client";

import { flatshareQuery } from "@/api/queries";
import { acceptFlatInvite } from "@/api/services/flatInviteService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import SectionTitle from "@/app/components/common/SectionTitle";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent, CardHeader } from "@/app/components/ui/card";
import { Input } from "@/app/components/ui/input";
import { useAuth } from "@/utils/auth/useAuth";
import { clearPendingInvite } from "@/utils/invitation";
import { useSubmit } from "@/utils/useSubmit";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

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

	const { submit, isSending, error } = useSubmit({
		read: () => inviteCode || null,
		send: async (code) => {
			const flat = await acceptFlatInvite({ invitation_code: code });
			clearPendingInvite();
			// The home page shows the flat without asking for it again.
			queryClient.setQueryData(flatshareQuery(flat.id).queryKey, flat);
			updateUser({ flat_id: flat.id });
		},
	});

	return (
		<Card className="w-full">
			<CardHeader>
				<SectionTitle>{t("title")}</SectionTitle>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<p className="italic">{fromLink ? t("fromLink") : t("hint")}</p>
				<form className="flex flex-col gap-2" onSubmit={submit}>
					<Input
						type="text"
						aria-label={t("codeLabel")}
						placeholder={t("codePlaceholder")}
						value={inviteCode ?? ""}
						onChange={(e) => setInviteCode(e.target.value)}
					/>
					<ErrorMessage error={error} />
					<Button className="w-full" type="submit" disabled={isSending}>
						{isSending ? tCommon("loading") : t("submit")}
					</Button>
					{isSending && <p className="text-blue-500">{t("inProgress")}</p>}
				</form>
			</CardContent>
		</Card>
	);
};

export default JoinFlatCard;
