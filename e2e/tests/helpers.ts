import { randomBytes } from "node:crypto";
import { type Page, expect } from "@playwright/test";

export type Account = { name: string; email: string };

// Each run creates its own accounts, so it can run again on the same database.
export const newRun = () => {
	const run = randomBytes(4).toString("hex");
	const account = (suffix: string): Account => ({
		name: `e2e-${run}-${suffix}`,
		email: `e2e-${run}-${suffix}@example.test`,
	});
	return {
		run,
		password: `E2e-${randomBytes(12).toString("base64url")}`,
		account,
	};
};

// Fills the registration form of the page that is open, and sends it.
// Registering logs in: the home page of a user without a flat follows.
export const fillRegistration = async (
	page: Page,
	account: Account,
	password: string,
) => {
	await page.getByLabel("Pseudo", { exact: true }).fill(account.name);
	await page.getByLabel("E-mail").fill(account.email);
	await page.getByLabel("Mot de passe").fill(password);
	await page.getByRole("checkbox").check();
	await page.getByRole("button", { name: "Créer mon compte" }).click();
};

export const register = async (
	page: Page,
	account: Account,
	password: string,
) => {
	await page.goto("/register");
	await fillRegistration(page, account, password);
	await expect(
		page.getByText("Tu n’as pas encore de colocation."),
	).toBeVisible();
};
