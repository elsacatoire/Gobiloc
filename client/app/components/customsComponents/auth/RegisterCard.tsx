"use client";

import AuthContext from "@/context/AuthContext";
import apiClient from "@/utils/api";
import {
	PASSWORD_RULES,
	checkRegistration,
	registrationError,
} from "@/utils/registration";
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

export const RegisterCard: React.FC = () => {
	const router = useRouter();

	// Local inputs's states
	const [username, setUsername] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [consent, setConsent] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const { login } = useContext(AuthContext);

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

		setIsLoading(true);
		try {
			await apiClient.post("/user/", {
				username: username.trim(),
				email: email.trim(),
				password,
			});
		} catch (error) {
			setError(registrationError(error));
			setIsLoading(false);
			return;
		}

		// The account exists: log in with it. On success the app opens.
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
	};

	return (
		<div>
			<Card className="w-[350px]">
				<form onSubmit={handleSubmit}>
					<CardHeader>
						<div className="flex justify-center mb-5">
							<LogoFullName />
						</div>
						<CardTitle>Ouvrir un compte</CardTitle>
						<CardDescription className="text-black">
							Enregistre toi pour rejoindre ta colloc et profiter des
							fonctionnalités de gobiloc. Tu as déjà un compte ?
							<Link
								href="/login/user"
								className="text-teal-700 visited:text-teal-700 underline font-semibold"
							>
								{" "}
								Se connecter
							</Link>
							<br />
							<GobilocDescriptionLink />
						</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="grid w-full items-center gap-4">
							<div className="flex flex-col gap-2">
								<Label htmlFor="username">Nom</Label>
								<Input
									type="text"
									id="username"
									value={username}
									onChange={handleUsernameChange}
									placeholder="Jane"
								/>
							</div>
							<div className="flex flex-col gap-2">
								<Label htmlFor="register-email">Email</Label>
								<Input
									type="email"
									id="register-email"
									value={email}
									onChange={handleUseremailChange}
									placeholder="user@mail.com"
								/>
							</div>
							<div className="flex flex-col gap-2">
								<Label htmlFor="password">Mot de passe</Label>
								<Input
									type="password"
									id="password"
									value={password}
									onChange={handlePasswordChange}
									placeholder="mot de passe"
									aria-describedby="password-rules"
								/>
								<span id="password-rules" className="text-xs text-gray-600">
									{PASSWORD_RULES}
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
									J&lsquo;accepte les{" "}
									<Link
										href="/gobiloc/terms"
										className="text-teal-700 visited:text-teal-800 underline"
									>
										conditions générales
									</Link>{" "}
									et la{" "}
									<Link
										href="/gobiloc/privacy"
										className="text-teal-700 visited:text-teal-800 underline"
									>
										politique de confidentialité
									</Link>
								</Label>
							</div>
							{error && (
								<p className="text-red-700 text-sm" role="alert">
									{error}
								</p>
							)}
						</div>
					</CardContent>
					<CardFooter className="flex justify-between">
						<Button type="button" variant="outline" onClick={clear}>
							Effacer
						</Button>
						<Button type="submit" disabled={isLoading}>
							{isLoading ? "Création..." : "Créer mon compte"}
						</Button>
					</CardFooter>
				</form>
			</Card>
		</div>
	);
};
