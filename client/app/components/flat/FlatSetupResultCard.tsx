"use client";

import { createFlatInvite } from "@/api/services/flatInviteService";
import ErrorText from "@/app/components/common/ErrorText";
import SectionTitle from "@/app/components/common/SectionTitle";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent, CardHeader } from "@/app/components/ui/card";
import { Input } from "@/app/components/ui/input";
import {
	type FlatSetupResult,
	type SetupInvitation,
	invitationLink,
} from "@/utils/invitation";
import { Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

type FlatSetupResultCardProps = {
	result: FlatSetupResult;
	onClose: () => void;
};

// What the flat form created: the flat, and one invitation link per person
// named. An invitation that could not be created is said so, by name, with a
// way to try again. Shown once: Gobiloc cannot list the codes afterwards.
const FlatSetupResultCard: React.FC<FlatSetupResultCardProps> = ({
	result,
	onClose,
}) => {
	const t = useTranslations("home.setupResult");
	const [invitations, setInvitations] = useState<SetupInvitation[]>(
		result.invitations,
	);
	const [copied, setCopied] = useState<number | null>(null);
	const [copyFailed, setCopyFailed] = useState(false);
	const [retrying, setRetrying] = useState<number | null>(null);
	const heading = useRef<HTMLHeadingElement>(null);
	// The address of the app, known in the browser only.
	const [origin, setOrigin] = useState("");

	useEffect(() => {
		// eslint-disable-next-line react-hooks/set-state-in-effect -- `window` does not exist while the server renders
		setOrigin(window.location.origin);
		// The form is gone: a keyboard or screen reader user lands on the result.
		heading.current?.focus();
	}, []);

	const failed = invitations.filter((invitation) => !invitation.code).length;

	const copy = async (index: number, link: string) => {
		setCopyFailed(false);
		try {
			await navigator.clipboard.writeText(link);
			setCopied(index);
			setTimeout(() => setCopied(null), 5000);
		} catch {
			setCopyFailed(true);
		}
	};

	const retry = async (index: number) => {
		setRetrying(index);
		try {
			const invitation = await createFlatInvite();
			setInvitations((current) =>
				current.map((item, position) =>
					position === index ? { ...item, code: invitation.code } : item,
				),
			);
		} catch {
			// Still failed: the line keeps its message.
		}
		setRetrying(null);
	};

	return (
		<Card className="w-full border-teal-600">
			<CardHeader className="pb-2">
				<SectionTitle
					ref={heading}
					tabIndex={-1}
					className="focus:outline-none"
				>
					{t("title", { name: result.flatName })}
				</SectionTitle>
			</CardHeader>
			<CardContent className="flex flex-col gap-3 text-sm">
				{invitations.length === 0 ? (
					<p>{t("noInvitation")}</p>
				) : (
					<>
						<p>{t("howTo")}</p>
						<p>{t("warning")}</p>
						{failed > 0 && (
							<ErrorText>{t("someFailed", { count: failed })}</ErrorText>
						)}
						<ul className="flex flex-col gap-3">
							{invitations.map((invitation, index) => {
								const link = invitation.code
									? invitationLink(invitation.code, origin)
									: null;
								return (
									// biome-ignore lint/suspicious/noArrayIndexKey: the list never changes order, and two people can have the same name
									<li key={index} className="flex flex-col gap-1">
										<p className="font-semibold">{invitation.name}</p>
										{link ? (
											<>
												<div className="flex flex-col gap-2 sm:flex-row">
													<Input
														type="text"
														readOnly
														value={link}
														aria-label={t("linkLabel", {
															name: invitation.name,
														})}
														className="border border-slate-500"
														onFocus={(e) => e.target.select()}
													/>
													<Button
														type="button"
														className="shrink-0"
														aria-label={
															copied === index
																? t("copied")
																: t("copyLabel", { name: invitation.name })
														}
														onClick={() => copy(index, link)}
													>
														<Copy aria-hidden="true" className="mr-1 h-4 w-4" />
														{copied === index ? t("copied") : t("copy")}
													</Button>
												</div>
												<p className="text-slate-700">
													{t.rich("code", {
														code: invitation.code ?? "",
														value: (chunks) => (
															<span className="font-bold select-all">
																{chunks}
															</span>
														),
													})}
												</p>
											</>
										) : (
											<div className="flex flex-wrap items-center gap-2">
												<p className="text-destructive">
													{t("failed", { name: invitation.name })}
												</p>
												<Button
													type="button"
													variant="outline"
													disabled={retrying !== null}
													aria-label={t("retryLabel", {
														name: invitation.name,
													})}
													onClick={() => retry(index)}
												>
													{retrying === index ? t("retrying") : t("retry")}
												</Button>
											</div>
										)}
									</li>
								);
							})}
						</ul>
						{copyFailed && <ErrorText>{t("copyFailed")}</ErrorText>}
						<p>{t("shownOnce")}</p>
					</>
				)}
				<Button type="button" className="self-end" onClick={onClose}>
					{t("close")}
				</Button>
			</CardContent>
		</Card>
	);
};

export default FlatSetupResultCard;
