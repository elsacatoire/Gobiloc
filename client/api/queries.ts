import { fetchFlatBudgets } from "@/api/services/budgetService";
import { fetchChecklists } from "@/api/services/checklistService";
import { fetchDocuments } from "@/api/services/documentService";
import { fetchFlatshare } from "@/api/services/flatService";
import { fetchCurrentUser } from "@/api/services/userService";
import {
	type DataTag,
	type QueryClient,
	type QueryKey,
	queryOptions,
} from "@tanstack/react-query";

// Everything the app reads from the API, each with its place in the shared
// cache (api/queryClient.ts): `useQuery(checklistsQuery(flatId))` in a page,
// and `changeData(queryClient, checklistsQuery(flatId), …)` after a change made
// by the user.

type FlatId = number | null | undefined;

// The account of the logged-in user.
export const currentUserQuery = () =>
	queryOptions({
		queryKey: ["currentUser"],
		queryFn: () => fetchCurrentUser(),
	});

// The start of the key of everything that belongs to one flat.
export const flatKey = (flatId: FlatId) => ["flat", flatId ?? null] as const;

// The flat and its flatmates.
export const flatshareQuery = (flatId: FlatId) =>
	queryOptions({
		queryKey: [...flatKey(flatId), "flatshare"],
		queryFn: () => fetchFlatshare(),
	});

// The checklists of the flat, each with its tasks: the page of one checklist
// reads it here too.
export const checklistsQuery = (flatId: FlatId) =>
	queryOptions({
		queryKey: [...flatKey(flatId), "checklists"],
		queryFn: () => fetchChecklists(),
	});

// The budgets of the flat, each with its expenses.
export const budgetsQuery = (flatId: FlatId) =>
	queryOptions({
		queryKey: [...flatKey(flatId), "budgets"],
		queryFn: () => fetchFlatBudgets(),
	});

export const documentsQuery = (flatId: FlatId) =>
	queryOptions({
		queryKey: [...flatKey(flatId), "documents"],
		queryFn: () => fetchDocuments(),
	});

// Puts in the cache a change the API has just accepted, instead of reading
// everything again. Nothing happens when the data was never read. A read in
// progress may have left before the change: it is dropped and made again.
export const changeData = <T>(
	queryClient: QueryClient,
	{ queryKey }: { queryKey: DataTag<QueryKey, T, Error> },
	change: (current: T) => T,
) => {
	const state = queryClient.getQueryState<T>(queryKey);
	if (state?.data === undefined) return;
	const isReading = state.fetchStatus === "fetching";
	if (isReading) {
		void queryClient.cancelQueries({ queryKey });
	}
	queryClient.setQueryData<T>(queryKey, change(state.data), {
		// As old as before: the changes of the flatmates are still to be read.
		updatedAt: state.dataUpdatedAt,
	});
	if (isReading) {
		void queryClient.invalidateQueries({ queryKey });
	}
};
