"use client";

import { createAccount } from "@/api/services/userService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import ErrorText from "@/app/components/common/ErrorText";
import FieldHint from "@/app/components/common/FieldHint";
import PageTitle from "@/app/components/common/PageTitle";
import TextLink from "@/app/components/common/TextLink";
import { Checkbox } from "@/app/components/ui/checkbox";
import type { Locale, WritingStyle } from "@/i18n/config";
import { AppError } from "@/i18n/errors";
import { type ProfileItems, emptyProfileItems } from "@/types/UserType";
import { useAuth } from "@/utils/auth/useAuth";
import { checkRegistration, registrationOptions } from "@/utils/registration";
import { useSubmit } from "@/utils/useSubmit";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import type React from "react";
import { useState } from "react";

import LogoFullName from "@/app/components/common/LogoFullName";
import GobilocDescriptionLink from "@/app/components/links/GobilocDescriptionLink";
import { Button } from "@/app/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
} from "@/app/components/ui/card";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import RegistrationOptionsFields from "./RegistrationOptionsFields";

const RegisterCard = () => {
	const router = useRouter();
	const t = useTranslations("auth");

	// Local inputs's states
	const [username, setUsername] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [consent, setConsent] = useState(false);
	const { login } = useAuth();
	// The optional part of the form, closed at first. A language or a writing
	// style is kept for the account only once the user chose it here.
	const [optionsOpen, setOptionsOpen] = useState(false);
	const [items, setItems] = useState<ProfileItems>(emptyProfileItems);
	const [language, setLanguage] = useState<Locale | null>(null);
	const [writingStyle, setWritingStyle] = useState<WritingStyle | null>(null);
	// True when the account was created, but without its optional fields.
	const [optionsNotSaved, setOptionsNotSaved] = useState(false);
	const [isLoggingIn, setIsLoggingIn] = useState(false);

	// Handeling input's changes
	const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setUsername(e.target.value);
	};
	const handleUseremailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setEmail(e.target.value);
	};
	const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setPassword(e.target.value);
	};

	// The account exists: log in with it. On success the app opens.
	const openApp = async () => {
		setIsLoggingIn(true);
		const loginFailure = await login(email.trim(), password);
		if (loginFailure) {
			router.push("/login/user");
		}
	};

	const { submit, isSending, error, clearError } = useSubmit({
		read: () => {
			const invalid = checkRegistration({ username, email, password, consent });
			if (invalid) throw new AppError(invalid);
			return { username: username.trim(), email: email.trim(), password };
		},
		send: async (account) => {
			const { optionsSaved } = await createAccount(
				account,
				registrationOptions(items, language, writingStyle),
			);
			if (!optionsSaved) {
				// The account exists without its optional fields: the user is told.
				setOptionsNotSaved(true);
				return;
			}
			await openApp();
		},
		once: true,
	});

	const clear = () => {
		setUsername("");
		setEmail("");
		setPassword("");
		setConsent(false);
		clearError();
		setItems(emptyProfileItems);
		setLanguage(null);
		setWritingStyle(null);
	};

	if (optionsNotSaved) {
		return (
			<Card>
				<CardHeader>
					<div className="flex justify-center mb-5">
						<LogoFullName />
					</div>
					<PageTitle>{t("register.title")}</PageTitle>
				</CardHeader>
				<CardContent>
					<ErrorText>{t("register.options.notSaved")}</ErrorText>
				</CardContent>
				<CardFooter className="flex justify-end">
					<Button type="button" disabled={isLoggingIn} onClick={openApp}>
						{isLoggingIn
							? t("register.options.loggingIn")
							: t("register.options.login")}
					</Button>
				</CardFooter>
			</Card>
		);
	}

	return (
		<div>
			<Card>
				<form onSubmit={submit}>
					<CardHeader>
						<div className="flex justify-center mb-5">
							<LogoFullName />
						</div>
						<PageTitle>{t("register.title")}</PageTitle>
						<CardDescription className="text-foreground">
							{t.rich("register.description", {
								link: (chunks) => (
									<TextLink href="/login/user">{chunks}</TextLink>
								),
							})}
							<br />
							<GobilocDescriptionLink />
						</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="grid w-full items-center gap-4">
							<div className="flex flex-col gap-2">
								<Label htmlFor="username">{t("register.name")}</Label>
								<Input
									type="text"
									id="username"
									value={username}
									onChange={handleUsernameChange}
									placeholder={t("register.namePlaceholder")}
								/>
							</div>
							<div className="flex flex-col gap-2">
								<Label htmlFor="register-email">{t("fields.email")}</Label>
								<Input
									type="email"
									id="register-email"
									value={email}
									onChange={handleUseremailChange}
									placeholder={t("fields.emailPlaceholder")}
								/>
							</div>
							<div className="flex flex-col gap-2">
								<Label htmlFor="password">{t("fields.password")}</Label>
								<Input
									type="password"
									id="password"
									value={password}
									onChange={handlePasswordChange}
									placeholder={t("fields.passwordPlaceholder")}
									aria-describedby="password-rules"
								/>
								<FieldHint id="password-rules">
									{t("register.passwordRules")}
								</FieldHint>
							</div>
							<div className="flex items-center space-x-2">
								<Checkbox
									id="consent"
									checked={consent}
									onCheckedChange={(checked) => setConsent(checked === true)}
								/>
								<Label htmlFor="consent">
									{t.rich("register.consent", {
										terms: (chunks) => (
											<TextLink href="/gobiloc/terms">{chunks}</TextLink>
										),
										privacy: (chunks) => (
											<TextLink href="/gobiloc/privacy">{chunks}</TextLink>
										),
									})}
								</Label>
							</div>
							<RegistrationOptionsFields
								open={optionsOpen}
								onOpenChange={setOptionsOpen}
								items={items}
								onItemsChange={(changes) =>
									setItems((current) => ({ ...current, ...changes }))
								}
								onLanguageChosen={setLanguage}
								onWritingStyleChosen={setWritingStyle}
							/>
							<ErrorMessage error={error} />
						</div>
					</CardContent>
					<CardFooter className="flex justify-between">
						<Button type="button" variant="outline" onClick={clear}>
							{t("clear")}
						</Button>
						<Button type="submit" disabled={isSending}>
							{isSending ? t("register.submitting") : t("register.submit")}
						</Button>
					</CardFooter>
				</form>
			</Card>
		</div>
	);
};

export default RegisterCard;
