import { expect, test } from "@playwright/test";
import { fillRegistration, newRun, register } from "./helpers";

// The entry into the app for a group: one account creates the flat and names
// its flatmates in one form, gets one invitation link per person, and a
// flatmate who opens their link creates an account and accepts.
const { run, password, account } = newRun();
const host = account("host");
const guest = account("guest");
const flatName = `Coloc ${run}`;

test("create a flat with its flatmates in one form, then join it from an invitation link", async ({
	page,
	browser,
}) => {
	// --- The host: the flat and two people to invite, in one form -----------
	await register(page, host, password);

	await page.getByLabel("Nom de la colocation").fill(flatName);
	await page.getByLabel("Prénom ou pseudo de la personne 1").fill("Léa");
	await page.getByRole("button", { name: "Ajouter une personne" }).click();
	// The new line takes the focus: the name is typed without a click.
	await expect(
		page.getByLabel("Prénom ou pseudo de la personne 2"),
	).toBeFocused();
	await page.keyboard.type("Erreur");
	await page.getByRole("button", { name: "Ajouter une personne" }).click();
	await page.getByLabel("Prénom ou pseudo de la personne 3").fill("Sam");
	await page.getByRole("button", { name: "Supprimer la ligne 2" }).click();
	await expect(
		page.getByLabel("Prénom ou pseudo de la personne 2"),
	).toHaveValue("Sam");
	await page.getByRole("button", { name: "Créer la colocation" }).click();

	// --- The result: the flat, and one link per person -----------------------
	await expect(
		page.getByRole("heading", {
			name: `La colocation « ${flatName} » est créée`,
		}),
	).toBeVisible();
	await expect(page.getByText("Ceci est ton espace")).toBeVisible();
	const linkOfLea = await page
		.getByRole("textbox", { name: "Lien d’invitation pour Léa" })
		.inputValue();
	const linkOfSam = await page
		.getByRole("textbox", { name: "Lien d’invitation pour Sam" })
		.inputValue();
	expect(linkOfLea).toMatch(/\/join#[\w-]{20}$/);
	expect(linkOfSam).toMatch(/\/join#[\w-]{20}$/);
	expect(linkOfSam).not.toBe(linkOfLea);
	// No invitation failed.
	await expect(page.getByText("pas pu")).toHaveCount(0);

	// --- A flatmate opens their link, in their own browser session -----------
	const otherContext = await browser.newContext();
	const other = await otherContext.newPage();
	await other.goto(linkOfLea);
	await expect(
		other.getByRole("heading", {
			name: "Invitation à rejoindre une colocation",
		}),
	).toBeVisible();
	// The code does not stay in the address bar.
	await expect(other).toHaveURL(/\/join$/);

	await other.getByRole("link", { name: "Créer un compte" }).click();
	await expect(other).toHaveURL(/\/register$/);
	await fillRegistration(other, guest, password);

	// Nobody is added without accepting: the code is filled in, not used yet.
	await expect(
		other.getByText("Le code de ton invitation est déjà saisi."),
	).toBeVisible();
	await expect(other.getByLabel("Code d’invitation")).toHaveValue(
		linkOfLea.split("#")[1],
	);
	await other.getByRole("button", { name: "Rejoindre la colocation" }).click();
	await expect(other.getByText("Ceci est ton espace")).toBeVisible();
	await expect(other.getByText(host.name).first()).toBeVisible();
	await otherContext.close();

	// --- The host sees the newcomer; the result is not shown again ----------
	await page.getByRole("button", { name: "Fermer" }).click();
	await page.reload();
	await expect(page.getByText(guest.name).first()).toBeVisible();
	await expect(
		page.getByRole("textbox", { name: "Lien d’invitation pour Léa" }),
	).toHaveCount(0);
});
