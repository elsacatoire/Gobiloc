import { randomBytes } from "node:crypto";
import { type Page, expect, test } from "@playwright/test";

// One journey over the whole app: two new accounts, one flat. Each run creates
// its own accounts, so it can run again on the same database.
const run = randomBytes(4).toString("hex");
const password = `E2e-${randomBytes(12).toString("base64url")}`;
const first = { name: `e2e-${run}-a`, email: `e2e-${run}-a@example.test` };
// `.test` never resolves: the link is read, never opened.
const documentUrl = `https://drive.example.test/${run}/bail.pdf`;
const second = { name: `e2e-${run}-b`, email: `e2e-${run}-b@example.test` };

const register = async (page: Page, account: typeof first) => {
	await page.goto("/register");
	await page.getByLabel("Pseudo", { exact: true }).fill(account.name);
	await page.getByLabel("E-mail").fill(account.email);
	await page.getByLabel("Mot de passe").fill(password);
	await page.getByRole("checkbox").check();
	await page.getByRole("button", { name: "Créer mon compte" }).click();
	// Registering logs in: the home page of a user without a flat.
	await expect(
		page.getByText("Tu n’as pas encore de colocation."),
	).toBeVisible();
};

// The budget page renders its list twice, for narrow and wide screens: keep
// the one that is shown.
const visibleText = (page: Page, text: string) =>
	page.getByText(text, { exact: true }).filter({ visible: true }).first();

// A row of the balance table: what the flatmate paid, and what they are owed
// (positive) or owe (negative). Amounts are written the French way, in the
// currency of the budget, with a non-breaking space before the sign (\s).
const expectBalance = async (
	page: Page,
	name: string,
	paid: string,
	balance: string,
) => {
	const cells = page
		.locator("table")
		.filter({ hasText: "Solde" })
		.getByRole("row")
		.filter({ hasText: name })
		.getByRole("cell");
	await expect(cells.nth(1)).toHaveText(new RegExp(`^${paid}\\s€$`));
	await expect(cells.nth(2)).toHaveText(new RegExp(`^${balance}\\s€$`));
};

test("register, share a flat, a list, an expense and a document between two accounts", async ({
	page,
	browser,
}) => {
	// --- First account: a flat, a list with a task, an expense -------------
	await register(page, first);

	await page.getByLabel("Nom de la colocation").fill(`Coloc ${run}`);
	// The budget opens with the flat: its currency is chosen here, and can be
	// changed until the first expense.
	await expect(page.getByLabel("Devise du budget")).toHaveValue("EUR");
	await expect(
		page.getByText("Tu pourras changer la devise tant que"),
	).toBeVisible();
	await page.getByRole("button", { name: "Créer la colocation" }).click();
	await expect(page.getByText("Ceci est ton espace")).toBeVisible();

	await page.getByRole("link", { name: "Listes" }).first().click();
	await page.getByRole("button", { name: "Créer une liste" }).click();
	await page.getByLabel("Nom de la liste").fill("Courses");
	await page.getByRole("button", { name: "Créer la liste" }).click();
	await expect(page).toHaveURL(/\/list\/\d+$/);
	await expect(page.getByRole("heading", { name: "Courses" })).toBeVisible();

	await page.getByLabel("Ajouter une tâche").fill("Acheter du pain");
	await page.getByRole("button", { name: "Ajouter", exact: true }).click();
	await expect(page.getByText("Acheter du pain")).toBeVisible();

	await page.getByRole("link", { name: "Budget" }).first().click();
	await page.getByLabel("Description de la dépense").fill("Courses du mois");
	await page.getByLabel("Montant (EUR)").fill("30");
	await page.getByLabel("Date de la dépense").fill("2026-12-24");
	await page.getByRole("button", { name: "Ajouter une dépense" }).click();
	await expect(visibleText(page, "Courses du mois")).toBeVisible();
	// Alone in the flat: paid 30, owed nothing.
	await expectBalance(page, first.name, "30,00", "0,00");

	// --- A document: a link to a file kept elsewhere --------------------------
	await page.getByRole("link", { name: "Documents" }).first().click();
	await page.getByRole("button", { name: "Ajouter un document" }).click();
	await page.getByLabel("Nom du document").fill("Bail");
	await page.getByLabel("Catégorie").selectOption("lease");
	// Refused before it is sent: the link must be https.
	await page
		.getByLabel("Lien", { exact: true })
		.fill("http://drive.example.test/bail");
	await page.getByRole("button", { name: "Ajouter le document" }).click();
	await expect(page.getByRole("alert")).toContainText("https://");
	await page.getByLabel("Lien", { exact: true }).fill(documentUrl);
	await page.getByRole("button", { name: "Ajouter le document" }).click();
	await expect(page.getByRole("link", { name: /^Bail/ })).toHaveAttribute(
		"href",
		documentUrl,
	);

	// --- Invitation ---------------------------------------------------------
	await page.getByRole("link", { name: "Coloc" }).first().click();
	await page.getByRole("button", { name: "Inviter à rejoindre" }).click();
	const code = await page
		.getByText("Voici le code d’invitation")
		.locator("span")
		.innerText();
	expect(code).not.toBe("");

	// --- Second account, in its own browser session: joins with the code ----
	const otherContext = await browser.newContext();
	const other = await otherContext.newPage();
	await register(other, second);

	await other.getByLabel("Code d’invitation").fill(code);
	await other.getByRole("button", { name: "Rejoindre la colocation" }).click();
	await expect(other.getByText("Ceci est ton espace")).toBeVisible();

	// The second account sees what the first one created.
	await other.getByRole("link", { name: "Listes" }).first().click();
	await expect(visibleText(other, "Courses")).toBeVisible();

	await other.getByRole("link", { name: "Budget" }).first().click();
	await expect(visibleText(other, "Courses du mois")).toBeVisible();
	await other.getByRole("link", { name: "Documents" }).first().click();
	const documentLink = other.getByRole("link", { name: /^Bail/ });
	await expect(documentLink).toHaveAttribute("href", documentUrl);
	await expect(documentLink).toHaveAttribute("rel", "noopener noreferrer");
	await other.getByRole("link", { name: "Budget" }).first().click();

	// 30 for two: the payer is owed 15, the newcomer owes 15.
	await expectBalance(other, first.name, "30,00", "15,00");
	await expectBalance(other, second.name, "0,00", "-15,00");
	await otherContext.close();

	// The first account sees the same balances on a fresh load of the page.
	await page.goto("/expense");
	await expectBalance(page, first.name, "30,00", "15,00");
	await expectBalance(page, second.name, "0,00", "-15,00");
});
