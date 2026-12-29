"use client";

import { handleError } from "@/api/handleError";
import { changePassword } from "@/api/services/userService";
import { AppDialogContent } from "@/app/components/customsComponents/common/AppDialogContent";
import ErrorMessage from "@/app/components/customsComponents/common/ErrorMessage";
import { Button } from "@/app/components/ui/button";
import { Dialog, DialogTitle, DialogTrigger } from "@/app/components/ui/dialog";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import type { ErrorKey } from "@/i18n/errors";
import { saveTokens } from "@/utils/auth/session";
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
	const [isOpen, setOpen] = useState(false);
	const [values, setValues] = useState(empty);
	const [error, setError] = useState<ErrorKey | null>(null);
	const [isSaving, setSaving] = useState(false);
	const [isDone, setDone] = useState(false);

	const changeOpen = (next: boolean) => {
		// No password stays in memory once the dialog is closed.
		setValues(empty);
		setError(null);
		if (next) setDone(false);
		setOpen(next);
	};

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (!values.current || !values.next) {
			setError("fieldRequired");
			return;
		}
		if (values.next !== values.repeated) {
			setError("passwordsDiffer");
			return;
		}
		setError(null);
		setSaving(true);
		try {
			const tokens = await changePassword(userId, values.current, values.next);
			saveTokens(tokens.access, tokens.refresh);
			changeOpen(false);
			setDone(true);
		} catch (failure) {
			setError(handleError(failure));
		}
		setSaving(false);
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
						<p id={`${id}-rules`} className="text-sm text-slate-700">
							{t("rules")}
						</p>
						{field("repeated", "new-password")}
						<p className="text-sm text-slate-700">{t("otherDevices")}</p>
						<ErrorMessage error={error} />
						<Button type="submit" className="self-end" disabled={isSaving}>
							{isSaving ? t("saving") : t("save")}
						</Button>
					</form>
				</AppDialogContent>
			</Dialog>
			{/* Always there, so that a screen reader says the text when it comes. */}
			<output className="block text-center text-sm text-teal-700 empty:hidden">
				{isDone && t("done")}
			</output>
		</div>
	);
};

export default ChangePassword;
