import { request } from "@/api/request";
import { AppError } from "@/i18n/errors";
import type { Flat } from "@/types/flat";
import apiClient, { apiFlatClient } from "@/utils/api";
import type { Currency } from "@/utils/currency";

export const fetchFlatshare = async (): Promise<Flat> => {
	const flat = await request<Flat>(apiFlatClient.get("/"), "flatFetchFailed");
	if (!Array.isArray(flat?.users)) {
		throw new AppError("invalidData");
	}
	return flat;
};

export const createFlat = (flat: {
	name: string;
	description: string | null;
	// It can be changed until the first expense.
	currency: Currency;
}): Promise<Flat> =>
	request(apiClient.post("/flat/", flat), "flatCreateFailed");

export const updateFlat = (
	changes: Pick<Flat, "name" | "description">,
): Promise<Flat> =>
	request(apiFlatClient.patch("/", changes), "flatUpdateFailed");

// Their expenses stay in the budget of the flat.
export const leaveFlat = (): Promise<void> =>
	request(apiFlatClient.post("/leave/"), "flatLeaveFailed");
