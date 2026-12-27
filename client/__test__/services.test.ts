import {
	createExpense,
	fetchFlatBudget,
	getFlatmatesBalance,
	updateBudgetCurrency,
} from "@/api/services/budgetService";
import {
	createChecklist,
	deleteChecklist,
	fetchChecklist,
	fetchChecklists,
	updateChecklistName,
} from "@/api/services/checklistService";
import { createFlatInvite } from "@/api/services/flatInviteService";
import {
	createFlat,
	fetchFlatshare,
	leaveFlat,
} from "@/api/services/flatService";
import { checkTask, createTask, deleteTask } from "@/api/services/taskService";
import { deleteAccount } from "@/api/services/userService";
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

const expense = { amount: 1, name: "bread", date: new Date(), user: 1 };

// Every call of the services that goes through `request`, with the key it
// falls back on when the API gives no code.
const calls: [string, () => Promise<unknown>, string][] = [
	["fetchFlatBudget", () => fetchFlatBudget(), "budgetFetchFailed"],
	[
		"updateBudgetCurrency",
		() => updateBudgetCurrency(1, "EUR"),
		"currencySaveFailed",
	],
	[
		"createExpense",
		() => createExpense(expense as never, 1),
		"expenseCreateFailed",
	],
	["getFlatmatesBalance", () => getFlatmatesBalance(), "balanceFetchFailed"],
	["fetchChecklist", () => fetchChecklist(1), "listFetchFailed"],
	["fetchChecklists", () => fetchChecklists(), "listsFetchFailed"],
	[
		"createChecklist",
		() => createChecklist({ name: "x" } as never),
		"listCreateFailed",
	],
	["deleteChecklist", () => deleteChecklist(1), "listDeleteFailed"],
	[
		"updateChecklistName",
		() => updateChecklistName(1, "x"),
		"listUpdateFailed",
	],
	["createFlatInvite", () => createFlatInvite(), "inviteFailed"],
	["fetchFlatshare", () => fetchFlatshare(), "flatFetchFailed"],
	[
		"createFlat",
		() => createFlat({ name: "x", description: null, currency: "EUR" }),
		"flatCreateFailed",
	],
	["leaveFlat", () => leaveFlat(), "flatLeaveFailed"],
	["checkTask", () => checkTask(1, 2, { done: true } as never), "updateFailed"],
	["createTask", () => createTask(1, "x"), "createFailed"],
	["deleteTask", () => deleteTask(1, 2), "deleteFailed"],
	["deleteAccount", () => deleteAccount(1), "accountDeleteFailed"],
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

describe("fetchChecklist", () => {
	it("returns null for a checklist the flat does not have", async () => {
		answerWith(() => Promise.reject(apiError(404, "not_found")));

		await expect(fetchChecklist(1)).resolves.toBeNull();
	});
});

describe("fetchFlatBudget", () => {
	it("returns the one budget of the flat, or null", async () => {
		answerWith(() => Promise.resolve({ data: [{ id: 3 }] }));
		await expect(fetchFlatBudget()).resolves.toEqual({ id: 3 });

		answerWith(() => Promise.resolve({ data: [] }));
		await expect(fetchFlatBudget()).resolves.toBeNull();
	});
});
