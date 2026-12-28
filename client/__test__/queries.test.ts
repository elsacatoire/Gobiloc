import { changeData, checklistsQuery } from "@/api/queries";
import { FRESH_FOR_MS, createQueryClient } from "@/api/queryClient";
import { fetchChecklists } from "@/api/services/checklistService";
import type { ChecklistType } from "@/types/ChecklistType";
import { aChecklist } from "./fixtures/checklist";

jest.mock("@/api/services/checklistService", () => ({
	fetchChecklists: jest.fn(),
}));

const fetchLists = fetchChecklists as jest.Mock;
const query = checklistsQuery(2);
const first = aChecklist({ id: 1 });
const second = aChecklist({ id: 2 });
const add = (current: ChecklistType[]) => [...current, second];

beforeEach(() => {
	fetchLists.mockReset();
	fetchLists.mockResolvedValue([first]);
});

describe("the shared cache", () => {
	afterEach(() => jest.useRealTimers());

	it("asks the API once for data read a moment ago, again later", async () => {
		jest.useFakeTimers();
		const queryClient = createQueryClient();

		await queryClient.fetchQuery(query);
		await queryClient.fetchQuery(query);
		expect(fetchLists).toHaveBeenCalledTimes(1);

		jest.setSystemTime(Date.now() + FRESH_FOR_MS + 1);
		await queryClient.fetchQuery(query);
		expect(fetchLists).toHaveBeenCalledTimes(2);
	});

	it("keeps the data of two flats apart", async () => {
		const queryClient = createQueryClient();
		await queryClient.fetchQuery(query);

		expect(
			queryClient.getQueryData(checklistsQuery(3).queryKey),
		).toBeUndefined();
	});

	it("never repeats a call that failed", async () => {
		fetchLists.mockRejectedValue(new Error("refused"));

		await expect(createQueryClient().fetchQuery(query)).rejects.toThrow();
		expect(fetchLists).toHaveBeenCalledTimes(1);
	});
});

describe("changeData", () => {
	it("puts the change in the cache without calling the API", async () => {
		const queryClient = createQueryClient();
		await queryClient.fetchQuery(query);

		changeData(queryClient, query, add);

		expect(queryClient.getQueryData(query.queryKey)).toEqual([first, second]);
		expect(fetchLists).toHaveBeenCalledTimes(1);
	});

	it("does not make old data look new", () => {
		const queryClient = createQueryClient();
		queryClient.setQueryData(query.queryKey, [first], { updatedAt: 1000 });

		changeData(queryClient, query, add);

		expect(queryClient.getQueryState(query.queryKey)?.dataUpdatedAt).toBe(1000);
	});

	it("does nothing when the data was never read", () => {
		const queryClient = createQueryClient();

		changeData(queryClient, query, add);

		expect(queryClient.getQueryData(query.queryKey)).toBeUndefined();
	});

	it("is not undone by an answer that left before the change", async () => {
		const queryClient = createQueryClient();
		queryClient.setQueryData(query.queryKey, [first], { updatedAt: 1 });
		let answer: (lists: ChecklistType[]) => void = () => {};
		fetchLists.mockReturnValue(
			new Promise((resolve) => {
				answer = resolve;
			}),
		);
		const reading = queryClient.fetchQuery(query).catch(() => undefined);

		changeData(queryClient, query, add);
		answer([first]);
		await reading;

		expect(queryClient.getQueryData(query.queryKey)).toEqual([first, second]);
		// To be read again by the next page that shows it.
		expect(queryClient.getQueryState(query.queryKey)?.isInvalidated).toBe(true);
	});
});
