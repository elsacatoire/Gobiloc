import { type Page, expect, test } from "@playwright/test";
import { newRun, register as registerAccount } from "./helpers";

// One journey over the whole app: two new accounts, one flat.
const { run, password, account } = newRun();
const first = account("a");
const second = account("b");
// `.test` never resolves: the link is read, never opened.
const documentUrl = `https://drive.example.test/${run}/bail.pdf`;

const register = (page: Page, who: typeof first) =>
	registerAccount(page, who, password);

// The budget page renders its list twice, for narrow and wide screens: keep
// the one that is shown.
const visibleText = (page: Page, text: string) =>
	page.getByText(text, { exact: true }).filter({ visible: true }).first();

const addExpense = async (page: Page, description: string, amount: string) => {
	await page.getByLabel("Description de la dépense").fill(description);
	await page.getByLabel("Montant (EUR)").fill(amount);
	await page.getByLabel("Date de la dépense").fill("2026-12-24");
	await page.getByRole("button", { name: "Ajouter une dépense" }).click();
	await expect(visibleText(page, description)).toBeVisible();
};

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
	await addExpense(page, "Courses du mois", "30");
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
	await expect(
		page.getByRole("alert").filter({ hasText: "https://" }),
	).toBeVisible();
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

	// The 30 were spent before the newcomer came: nothing is owed.
	await expectBalance(other, first.name, "30,00", "0,00");
	await expectBalance(other, second.name, "0,00", "0,00");

	// The next expense is for the two of them: 10 each.
	await addExpense(other, "Ampoules", "20");
	await expectBalance(other, first.name, "30,00", "-10,00");
	await expectBalance(other, second.name, "20,00", "10,00");
	await otherContext.close();

	// The first account sees the same balances on a fresh load of the page.
	// The former address, kept in old links and bookmarks.
	await page.goto("/expense");
	await expect(page).toHaveURL("/budget");
	await expectBalance(page, first.name, "30,00", "-10,00");
	await expectBalance(page, second.name, "20,00", "10,00");
});
