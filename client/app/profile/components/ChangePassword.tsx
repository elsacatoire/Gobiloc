"use client";

import { changePassword } from "@/api/services/userService";
import AppDialogContent from "@/app/components/common/AppDialogContent";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import FieldHint from "@/app/components/common/FieldHint";
import { Button } from "@/app/components/ui/button";
import { Dialog, DialogTitle, DialogTrigger } from "@/app/components/ui/dialog";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import { AppError } from "@/i18n/errors";
import { saveTokens } from "@/utils/auth/session";
import { useSubmit } from "@/utils/useSubmit";
import { KeyRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";

type ChangePasswordProps = {
	userId: number;
	// For password managers: whose password it is.
	email: string;
};

const empty = { current: "", next: "", repeated: "" };

// Changes the password of the logged-in user. The new one is typed twice:
// Gobiloc has no way to recover a password, so a typing mistake would lock the
// user out. The other devices are logged out; this one gets new tokens.
const ChangePassword = ({ userId, email }: ChangePasswordProps) => {
	const t = useTranslations("profile.password");
	const id = useId();
	const [isOpen, setIsOpen] = useState(false);
	const [values, setValues] = useState(empty);
	const [isDone, setIsDone] = useState(false);

	const { submit, isSending, error, clearError } = useSubmit({
		read: () => {
			const { current, next, repeated } = values;
			if (!current || !next) throw new AppError("fieldRequired");
			if (next !== repeated) throw new AppError("passwordsDiffer");
			return { current, next };
		},
		send: async ({ current, next }) => {
			const tokens = await changePassword(userId, current, next);
			saveTokens(tokens.access, tokens.refresh);
			setValues(empty);
			setIsOpen(false);
			setIsDone(true);
		},
	});

	const changeOpen = (next: boolean) => {
		// No password stays in memory once the dialog is closed.
		setValues(empty);
		clearError();
		if (next) setIsDone(false);
		setIsOpen(next);
	};

	const field = (
		name: keyof typeof empty,
		autoComplete: "current-password" | "new-password",
	) => (
		<>
			<Label htmlFor={`${id}-${name}`}>{t(name)}</Label>
			<Input
				id={`${id}-${name}`}
				type="password"
				autoComplete={autoComplete}
				value={values[name]}
				aria-describedby={name === "next" ? `${id}-rules` : undefined}
				onChange={(event) =>
					setValues((current) => ({ ...current, [name]: event.target.value }))
				}
			/>
		</>
	);

	return (
		<div className="flex w-full flex-col gap-1">
			<Dialog open={isOpen} onOpenChange={changeOpen}>
				<DialogTrigger asChild>
					<Button variant="outline" className="w-full">
						<KeyRound aria-hidden="true" className="min-w-10" />
						{t("open")}
					</Button>
				</DialogTrigger>
				<AppDialogContent>
					<DialogTitle>{t("open")}</DialogTitle>
					<form onSubmit={submit} className="flex flex-col gap-2">
						<input
							type="text"
							autoComplete="username"
							value={email}
							readOnly
							hidden
						/>
						{field("current", "current-password")}
						{field("next", "new-password")}
						<FieldHint id={`${id}-rules`}>{t("rules")}</FieldHint>
						{field("repeated", "new-password")}
						<FieldHint>{t("otherDevices")}</FieldHint>
						<ErrorMessage error={error} />
						<Button type="submit" className="self-end" disabled={isSending}>
							{isSending ? t("saving") : t("save")}
						</Button>
					</form>
				</AppDialogContent>
			</Dialog>
			{/* Always there, so that a screen reader says the text when it comes. */}
			<output className="block text-center text-sm text-success empty:hidden">
				{isDone && t("done")}
			</output>
		</div>
	);
};

export default ChangePassword;
