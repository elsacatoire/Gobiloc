"use client";

import LogoFullName from "@/app/components/customsComponents/design/LogoFullName";
import GobilocDescriptionLink from "@/app/components/customsComponents/links/GobilocDescriptionLink";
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
import AuthContext from "@/context/AuthContext";
import type { ErrorKey } from "@/i18n/errors";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type React from "react";
import { useContext, useState } from "react";

export default function LoginCard() {
	const t = useTranslations("auth");
	const tErrors = useTranslations("errors");
	const { login } = useContext(AuthContext);
	const [error, setError] = useState<ErrorKey | null>(null);
	const [isLoading, setIsLoading] = useState(false);

	// Local inputs's states
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");

	// Handeling input's changes
	const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setEmail(e.target.value);
	};
	const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setPassword(e.target.value);
	};

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		setError(null);
		setIsLoading(true);
		const message = await login(email, password);
		if (message) {
			setError(message);
			setIsLoading(false);
		}
	};

	const clear = () => {
		setEmail("");
		setPassword("");
		setError(null);
	};

	return (
		<div className="flex justify-center mt-1 md:mt-10">
			<Card className="w-[350px]">
				<form onSubmit={handleSubmit}>
					<CardHeader>
						<div className="flex justify-center mb-5">
							<LogoFullName />
						</div>
						<CardTitle>{t("login.title")}</CardTitle>
						<CardDescription>
							{t.rich("login.description", {
								link: (chunks) => (
									<Link
										href="/register"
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
							<div className="flex flex-col space-y-1.5">
								<Label htmlFor="login-email">{t("fields.email")}</Label>
								<Input
									type="email"
									id="login-email"
									required
									name="email"
									value={email}
									onChange={handleEmailChange}
									placeholder={t("fields.emailPlaceholder")}
								/>
							</div>
							<div className="flex flex-col space-y-1.5">
								<Label htmlFor="login-password">{t("fields.password")}</Label>
								<Input
									type="password"
									id="login-password"
									name="password"
									required
									value={password}
									onChange={handlePasswordChange}
									placeholder={t("fields.passwordPlaceholder")}
								/>
							</div>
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
							{isLoading ? t("login.submitting") : t("login.submit")}
						</Button>
					</CardFooter>
				</form>
			</Card>
		</div>
	);
}
