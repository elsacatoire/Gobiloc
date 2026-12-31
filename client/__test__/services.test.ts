import {
	createBudget,
	createExpense,
	createRepayment,
	deleteBudget,
	deleteExpense,
	deleteRepayment,
	fetchFlatBudgets,
	renameBudget,
	updateBudgetCurrency,
} from "@/api/services/budgetService";
import {
	createChecklist,
	deleteChecklist,
	fetchChecklists,
	updateChecklistName,
} from "@/api/services/checklistService";
import {
	createDocument,
	deleteDocument,
	fetchDocuments,
	updateDocument,
} from "@/api/services/documentService";
import { createFlatInvite } from "@/api/services/flatInviteService";
import {
	createFlat,
	fetchFlatshare,
	leaveFlat,
	updateFlat,
} from "@/api/services/flatService";
import { sendProfileSuggestion } from "@/api/services/profileSuggestionService";
import {
	createTask,
	deleteTasks,
	updateTask,
} from "@/api/services/taskService";
import { changePassword, deleteAccount } from "@/api/services/userService";
import apiClient, { apiFlatClient } from "@/utils/api";
import { AxiosError } from "axios";
import { apiError } from "./helpers/apiError";

jest.mock("@/utils/api", () => {
	const client = () => ({
		get: jest.fn(),
		post: jest.fn(),
		patch: jest.fn(),
		delete: jest.fn(),
	});
	return { __esModule: true, default: client(), apiFlatClient: client() };
});

const methods = ["get", "post", "patch", "delete"] as const;
const answerWith = (answer: () => Promise<unknown>) => {
	for (const client of [apiClient, apiFlatClient]) {
		for (const method of methods) {
			(client[method] as jest.Mock).mockImplementation(answer);
		}
	}
};

const repayment = {
	payer: 2,
	receiver: 1,
	amount: 5,
	date: "2026-12-24T00:00:00.000Z",
};

const expense = {
	amount: 1,
	description: "bread",
	date: "2026-12-24T00:00:00Z",
	user: 1,
};

// Every call of the services that goes through `request`, with the key it
// falls back on when the API gives no code.
const calls: [string, () => Promise<unknown>, string][] = [
	["fetchFlatBudgets", () => fetchFlatBudgets(), "budgetFetchFailed"],
	["createBudget", () => createBudget("Trip", "SEK"), "budgetCreateFailed"],
	["deleteBudget", () => deleteBudget(1), "budgetDeleteFailed"],
	[
		"updateBudgetCurrency",
		() => updateBudgetCurrency(1, "EUR"),
		"currencySaveFailed",
	],
	["createExpense", () => createExpense(expense, 1), "expenseCreateFailed"],
	["deleteExpense", () => deleteExpense(1, 2), "expenseDeleteFailed"],
	[
		"createRepayment",
		() => createRepayment(repayment, 1),
		"repaymentCreateFailed",
	],
	["deleteRepayment", () => deleteRepayment(1, 2), "repaymentDeleteFailed"],
	["fetchChecklists", () => fetchChecklists(), "listsFetchFailed"],
	["createChecklist", () => createChecklist({ name: "x" }), "listCreateFailed"],
	["deleteChecklist", () => deleteChecklist(1), "listDeleteFailed"],
	[
		"updateChecklistName",
		() => updateChecklistName(1, "x"),
		"listUpdateFailed",
	],
	[
		"sendProfileSuggestion",
		() => sendProfileSuggestion({ kind: "diet", text: "x" }),
		"suggestionSendFailed",
	],
	["createFlatInvite", () => createFlatInvite(), "inviteFailed"],
	["fetchFlatshare", () => fetchFlatshare(), "flatFetchFailed"],
	[
		"createFlat",
		() => createFlat({ name: "x", description: null, currency: "EUR" }),
		"flatCreateFailed",
	],
	["leaveFlat", () => leaveFlat(), "flatLeaveFailed"],
	[
		"updateFlat",
		() => updateFlat({ name: "x", description: null }),
		"flatUpdateFailed",
	],
	["renameBudget", () => renameBudget(1, "x"), "budgetRenameFailed"],
	["updateTask", () => updateTask(1, 2, { done: true }), "updateFailed"],
	["createTask", () => createTask(1, "x"), "createFailed"],
	["deleteTasks", () => deleteTasks(1, [2, 3]), "deleteFailed"],
	["fetchDocuments", () => fetchDocuments(), "documentsFetchFailed"],
	["createDocument", () => createDocument({} as never), "documentAddFailed"],
	[
		"updateDocument",
		() => updateDocument(1, {} as never),
		"documentUpdateFailed",
	],
	["deleteDocument", () => deleteDocument(1), "documentDeleteFailed"],
	["deleteAccount", () => deleteAccount(1), "accountDeleteFailed"],
	["changePassword", () => changePassword(1, "a", "b"), "passwordChangeFailed"],
];

describe.each(calls)("%s", (_name, call, fallbackKey) => {
	it("takes its message from the code of the API", async () => {
		answerWith(() => Promise.reject(apiError(403, "not_flat_member")));

		await expect(call()).rejects.toMatchObject({ key: "forbidden" });
	});

	it("has its own message when the API gives no code", async () => {
		answerWith(() => Promise.reject(new AxiosError("Network Error")));

		await expect(call()).rejects.toMatchObject({ key: fallbackKey });
	});
});

describe.each([
	["fetchChecklists", fetchChecklists],
	["fetchDocuments", fetchDocuments],
	["fetchFlatshare", fetchFlatshare],
])("%s", (_name, call: () => Promise<unknown>) => {
	it("refuses an answer that is not the one of the API", async () => {
		answerWith(() => Promise.resolve({ data: "<html>" }));

		await expect(call()).rejects.toMatchObject({ key: "invalidData" });
	});
});

// The flat, the checklist and the budget are those of the URL: the API
// ignores them in a body, so no request carries them.
describe("the bodies of the requests", () => {
	const post = apiFlatClient.post as jest.Mock;

	beforeEach(() => answerWith(() => Promise.resolve({ data: {} })));

	it("createChecklist sends the name and the category", async () => {
		await createChecklist({ name: "x", category: "cleaning" });

		expect(post).toHaveBeenCalledWith("/todo/", {
			name: "x",
			category: "cleaning",
		});
	});

	it("createTask sends the content", async () => {
		await createTask(5, "bread");

		expect(post).toHaveBeenCalledWith("/todo/5/task/", { content: "bread" });
	});

	it("createExpense sends the expense", async () => {
		await createExpense(expense, 9);

		expect(post).toHaveBeenCalledWith("/budget/9/expense/", expense);
		expect(expense).not.toHaveProperty("budget");
	});
});
