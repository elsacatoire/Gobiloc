import { request } from "@/api/request";
import type { FlatType } from "@/types/FlatType";
import apiClient, { apiFlatClient } from "@/utils/api";
import type { Currency } from "@/utils/currency";

export const fetchFlatshare = (): Promise<FlatType> =>
	request(apiFlatClient.get("/"), "flatFetchFailed");

export const createFlat = (flat: {
	name: string;
	description: string | null;
	// The currency of the budget created with the flat; it can be changed on
	// the budget page until the first expense.
	currency: Currency;
}): Promise<FlatType> =>
	request(apiClient.post("/flat/", flat), "flatCreateFailed");

// The logged-in user leaves their flat. Their expenses stay in its budget.
export const leaveFlat = (): Promise<void> =>
	request(apiFlatClient.post("/leave/"), "flatLeaveFailed");
