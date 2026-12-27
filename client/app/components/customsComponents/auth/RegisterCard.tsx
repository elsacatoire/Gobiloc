"use client";

import AuthContext from "@/context/AuthContext";
import type { Locale, WritingStyle } from "@/i18n/config";
import type { ErrorKey } from "@/i18n/errors";
import { type ProfileItems, emptyProfileItems } from "@/types/UserType";
import apiClient from "@/utils/api";
import {
	checkRegistration,
	onlyOptionsRefused,
	registrationError,
	registrationOptions,
} from "@/utils/registration";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import type React from "react";
import { type FormEvent, useContext, useState } from "react";

import { Button } from "@/app/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/app/components/ui/card";
import { Input } from "@/app/components/ui/input";
import { Label } from "@/app/components/ui/label";
import Link from "next/link";
import LogoFullName from "../design/LogoFullName";
import GobilocDescriptionLink from "../links/GobilocDescriptionLink";
import { RegistrationOptions } from "./RegistrationOptions";

export const RegisterCard: React.FC = () => {
	const router = useRouter();
	const t = useTranslations("auth");
	const tErrors = useTranslations("errors");

	// Local inputs's states
	const [username, setUsername] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [consent, setConsent] = useState(false);
	const [error, setError] = useState<ErrorKey | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const { login } = useContext(AuthContext);
	// The optional part of the form, closed at first. A language or a writing
	// style is kept for the account only once the user chose it here.
	const [optionsOpen, setOptionsOpen] = useState(false);
	const [items, setItems] = useState<ProfileItems>(emptyProfileItems);
	const [language, setLanguage] = useState<Locale | null>(null);
	const [writingStyle, setWritingStyle] = useState<WritingStyle | null>(null);
	// True when the account was created, but without its optional fields.
	const [optionsNotSaved, setOptionsNotSaved] = useState(false);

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

	const handleConsentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setConsent(e.target.checked);
	};

	// Handeling the login form submission
	const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		setError(null);

		const invalid = checkRegistration({ username, email, password, consent });
		if (invalid) {
			setError(invalid);
			return;
		}

		const account = {
			username: username.trim(),
			email: email.trim(),
			password,
		};
		const options = registrationOptions(items, language, writingStyle);

		setIsLoading(true);
		try {
			await apiClient.post("/user/", { ...account, ...options });
		} catch (error) {
			if (!onlyOptionsRefused(error, options)) {
				setError(registrationError(error));
				setIsLoading(false);
				return;
			}
			// Only optional fields are refused: they never block the account.
			// It is created without them, and the user is told.
			try {
				await apiClient.post("/user/", account);
			} catch (retryError) {
				setError(registrationError(retryError));
				setIsLoading(false);
				return;
			}
			setOptionsNotSaved(true);
			setIsLoading(false);
			return;
		}

		await openApp();
	};

	// The account exists: log in with it. On success the app opens.
	const openApp = async () => {
		setIsLoading(true);
		const loginFailure = await login(email.trim(), password);
		if (loginFailure) {
			router.push("/login/user");
		}
	};

	const clear = () => {
		setUsername("");
		setEmail("");
		setPassword("");
		setConsent(false);
		setError(null);
		setItems(emptyProfileItems);
		setLanguage(null);
		setWritingStyle(null);
	};

	if (optionsNotSaved) {
		return (
			<Card className="w-[350px]">
				<CardHeader>
					<div className="flex justify-center mb-5">
						<LogoFullName />
					</div>
					<CardTitle>{t("register.title")}</CardTitle>
				</CardHeader>
				<CardContent>
					<p role="alert">{t("register.options.notSaved")}</p>
				</CardContent>
				<CardFooter className="flex justify-end">
					<Button type="button" disabled={isLoading} onClick={openApp}>
						{isLoading
							? t("register.options.loggingIn")
							: t("register.options.login")}
					</Button>
				</CardFooter>
			</Card>
		);
	}

	return (
		<div>
			<Card className="w-[350px]">
				<form onSubmit={handleSubmit}>
					<CardHeader>
						<div className="flex justify-center mb-5">
							<LogoFullName />
						</div>
						<CardTitle>{t("register.title")}</CardTitle>
						<CardDescription className="text-black">
							{t.rich("register.description", {
								link: (chunks) => (
									<Link
										href="/login/user"
										className="text-teal-700 visited:text-teal-700 underline font-semibold"
									>
										{chunks}
									</Link>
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
								<span id="password-rules" className="text-xs text-gray-600">
									{t("register.passwordRules")}
								</span>
							</div>
							<div className="flex items-center space-x-2">
								<input
									type="checkbox"
									id="consent"
									checked={consent}
									onChange={handleConsentChange}
								/>
								<Label htmlFor="consent">
									{t.rich("register.consent", {
										terms: (chunks) => (
											<Link
												href="/gobiloc/terms"
												className="text-teal-700 visited:text-teal-800 underline"
											>
												{chunks}
											</Link>
										),
										privacy: (chunks) => (
											<Link
												href="/gobiloc/privacy"
												className="text-teal-700 visited:text-teal-800 underline"
											>
												{chunks}
											</Link>
										),
									})}
								</Label>
							</div>
							<RegistrationOptions
								open={optionsOpen}
								onOpenChange={setOptionsOpen}
								items={items}
								onItemsChange={(changes) =>
									setItems((current) => ({ ...current, ...changes }))
								}
								onLanguageChosen={setLanguage}
								onWritingStyleChosen={setWritingStyle}
							/>
							{error && (
								<p className="text-red-700 text-sm" role="alert">
									{tErrors(error)}
								</p>
							)}
						</div>
					</CardContent>
					<CardFooter className="flex justify-between">
						<Button type="button" variant="outline" onClick={clear}>
							{t("clear")}
						</Button>
						<Button type="submit" disabled={isLoading}>
							{isLoading ? t("register.submitting") : t("register.submit")}
						</Button>
					</CardFooter>
				</form>
			</Card>
		</div>
	);
};
