"use client";

import { handleError } from "@/api/handleError";
import { createFlatInvite } from "@/api/services/flatInviteService";
import ErrorMessage from "@/app/components/customsComponents/common/ErrorMessage";
import type { ErrorKey } from "@/i18n/errors";
import { Copy, Mail } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "../../ui/button";

type InviteCodeProps = {
	className?: string;
};

// A button that creates an invitation code for the user's flat, then shows
// the code with a way to copy it.
const InviteCode: React.FC<InviteCodeProps> = ({ className = "w-full" }) => {
	const [inviteCode, setInviteCode] = useState<string | null>(null);
	const [copied, setCopied] = useState(false);
	const [error, setError] = useState<ErrorKey | null>(null);
	const t = useTranslations("home.invite");

	const handleInvite = async () => {
		setError(null);
		try {
			const invite = await createFlatInvite();
			setInviteCode(invite.code);
		} catch (error) {
			setError(handleError(error));
		}
	};

	const handleCopy = async () => {
		if (!inviteCode) return;
		try {
			await navigator.clipboard.writeText(inviteCode);
			setCopied(true);
			setTimeout(() => setCopied(false), 5000);
		} catch {
			setError("copyFailed");
		}
	};

	if (!inviteCode) {
		return (
			<div className={className}>
				<Button className="w-full" onClick={handleInvite}>
					<Mail className="min-w-10" />
					{t("submit")}
				</Button>
				<ErrorMessage error={error} />
			</div>
		);
	}

	return (
		<div className={`flex flex-col text-center text-sm ${className}`}>
			<p>
				{t.rich("code", {
					code: inviteCode,
					value: (chunks) => (
						<span className="font-bold select-all">{chunks}</span>
					),
				})}
			</p>
			<p>{t("validity")}</p>
			<Button className="mt-2 flex items-center" onClick={handleCopy}>
				<Copy className="mr-2" />
				{copied ? t("copied") : t("copy")}
			</Button>
			<ErrorMessage error={error} />
		</div>
	);
};

export default InviteCode;
