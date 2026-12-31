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

// Everything the app reads from the API, for `useQuery`. After a change made by the
// user, `changeData` puts it in the cache.

type FlatId = number | null | undefined;

export const currentUserQuery = () =>
	queryOptions({
		queryKey: ["currentUser"],
		queryFn: () => fetchCurrentUser(),
	});

// The start of the key of everything that belongs to one flat.
export const flatKey = (flatId: FlatId) => ["flat", flatId ?? null] as const;

export const flatshareQuery = (flatId: FlatId) =>
	queryOptions({
		queryKey: [...flatKey(flatId), "flatshare"],
		queryFn: () => fetchFlatshare(),
	});

// Each with its tasks.
export const checklistsQuery = (flatId: FlatId) =>
	queryOptions({
		queryKey: [...flatKey(flatId), "checklists"],
		queryFn: () => fetchChecklists(),
	});

// Each with its expenses and its repayments.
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

// Puts a change the API accepted in the cache. A read in progress may have left
// before that change: it is made again.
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
