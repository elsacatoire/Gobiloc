import { answerConfirm } from "@/__test__/helpers/confirm";
import { createQueryClient } from "@/api/queryClient";
import { fetchFlatBudgets } from "@/api/services/budgetService";
import { fetchFlatshare, leaveFlat } from "@/api/services/flatService";
import { deleteAccount, fetchCurrentUser } from "@/api/services/userService";
import ProfilePage from "@/app/profile/page";
import { AppError } from "@/i18n/errors";
import { act, fireEvent, screen } from "@testing-library/react";
import { aRepayment, anExpense, aBudget as budget } from "./fixtures/budget";
import { aFlat, aFlatmate } from "./fixtures/flat";
import { aUser } from "./fixtures/user";
import { logIn } from "./helpers/auth";
import { renderWithIntl } from "./helpers/render";
import { plainSpaces } from "./helpers/spaces";

jest.mock("next/navigation", () => ({
	useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@/utils/auth/withAuth", () => ({
	__esModule: true,
	default: (Component: React.ComponentType) => Component,
}));
jest.mock(
	"@/utils/auth/useAuth",
	() => jest.requireActual("./helpers/auth").useAuthModule,
);
jest.mock("@/api/services/budgetService", () => ({
	fetchFlatBudgets: jest.fn(),
}));
jest.mock("@/api/services/flatService", () => ({
	fetchFlatshare: jest.fn(),
	leaveFlat: jest.fn(),
}));
jest.mock("@/api/services/userService", () => ({
	fetchCurrentUser: jest.fn(),
	deleteAccount: jest.fn(),
}));

const budgets = fetchFlatBudgets as jest.Mock;
const flat = fetchFlatshare as jest.Mock;
const alice = aFlatmate({ id: 1, username: "Alice" });
const bob = aFlatmate({ id: 2, username: "Bob" });

// What the dialog says once the button has been pressed.
const ask = async (button: RegExp) => {
	renderWithIntl(<ProfilePage />, { queryClient: createQueryClient() });
	const opener = await screen.findByRole("button", { name: button });
	await act(async () => fireEvent.click(opener));
	const dialog = await screen.findByRole("alertdialog");
	return plainSpaces(dialog.textContent ?? "");
};

beforeEach(() => {
	jest.resetAllMocks();
	// Alice, in the flat 2.
	logIn({ user_id: 1, flat_id: 2 });
	(fetchCurrentUser as jest.Mock).mockResolvedValue(aUser());
	flat.mockResolvedValue(aFlat({ users: [alice, bob] }));
	budgets.mockResolvedValue([
		budget({ expenses: [anExpense({ amount: "30.00", user: 2 })] }),
	]);
});

describe("what is owed, before leaving", () => {
	it("says what the user still owes, and lets them leave", async () => {
		const text = await ask(/Quitter la colocation/);

		expect(text).toContain("Tu dois encore 15,00 € à Bob");
		expect(text).toContain("Tu peux continuer quand même");
		expect(leaveFlat).not.toHaveBeenCalled();
		await answerConfirm("Quitter");
		expect(leaveFlat).toHaveBeenCalledTimes(1);
	});

	it("says the same before the deletion of the account", async () => {
		const text = await ask(/Supprimer mon compte/);

		expect(text).toContain("Tu dois encore 15,00 € à Bob");
		await answerConfirm("Supprimer");
		expect(deleteAccount).toHaveBeenCalledWith(1);
	});

	it("names each budget when there are several, with what others owe the user", async () => {
		budgets.mockResolvedValue([
			budget({
				id: 1,
				name: "Commun",
				expenses: [anExpense({ amount: "30.00", user: 2 })],
			}),
			budget({
				id: 2,
				name: "Suède",
				currency: "SEK",
				expenses: [
					anExpense({ amount: "90.00", user: 1, shared_by: [1, 2, 9] }),
				],
				former_flatmates: [{ id: 9, username: "Carol" }],
			}),
		]);

		const text = await ask(/Quitter la colocation/);

		expect(text).toContain("Commun : Tu dois encore 15,00 € à Bob");
		expect(text).toContain("Suède : Bob te doit encore 30,00 SEK");
		expect(text).toContain(
			"Suède : Carol (ex-colocataire) te doit encore 30,00 SEK",
		);
	});

	it("leaves out what the others owe each other", async () => {
		budgets.mockResolvedValue([
			budget({
				expenses: [anExpense({ user: 2, shared_by: [2, 9] })],
				former_flatmates: [{ id: 9, username: "Carol" }],
			}),
		]);

		const text = await ask(/Quitter la colocation/);

		expect(text).toContain("Tu ne dois rien, et personne ne te doit rien.");
		expect(text).not.toContain("Carol");
	});

	it("warns the last person that the amounts go with the flat", async () => {
		flat.mockResolvedValue(aFlat({ users: [alice] }));
		budgets.mockResolvedValue([
			budget({
				expenses: [anExpense({ amount: "30.00" })],
				repayments: [aRepayment({ amount: "5.00" })],
				former_flatmates: [{ id: 2, username: null }],
			}),
		]);

		const text = await ask(/Quitter la colocation/);

		expect(text).toContain("Ex-colocataire te doit encore 10,00 €");
		expect(text).toContain("ces montants seront supprimés avec elle");
		expect(text).not.toContain("Tu peux continuer quand même");
	});

	it("still asks, and says it does not know, when the budgets cannot be read", async () => {
		budgets.mockRejectedValue(new AppError("budgetFetchFailed"));

		const text = await ask(/Quitter la colocation/);

		expect(text).toContain("Impossible de vérifier");
		await answerConfirm("Quitter");
		expect(leaveFlat).toHaveBeenCalledTimes(1);
	});

	it("asks without reading anything when the user has no flat", async () => {
		logIn({ user_id: 1, flat_id: null });

		const text = await ask(/Supprimer mon compte/);

		expect(text).not.toContain("Tu ne dois rien");
		expect(budgets).not.toHaveBeenCalled();
	});

	it("is read with the question by a screen reader", async () => {
		await ask(/Quitter la colocation/);

		expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(
			/Tu dois encore 15,00\s€ à Bob/,
		);
	});
});
