import { request } from "@/api/request";
import { AppError } from "@/i18n/errors";
import type { FlatType } from "@/types/FlatType";
import apiClient, { apiFlatClient } from "@/utils/api";
import type { Currency } from "@/utils/currency";

// The flat of the user, with its flatmates.
export const fetchFlatshare = async (): Promise<FlatType> => {
	const flat = await request<FlatType>(
		apiFlatClient.get("/"),
		"flatFetchFailed",
	);
	if (!Array.isArray(flat?.users)) {
		throw new AppError("invalidData");
	}
	return flat;
};

export const createFlat = (flat: {
	name: string;
	description: string | null;
	// The currency of the budget created with the flat; it can be changed on
	// the budget page until the first expense.
	currency: Currency;
}): Promise<FlatType> =>
	request(apiClient.post("/flat/", flat), "flatCreateFailed");

// Any member can change the name and the description of the flat.
export const updateFlat = (
	changes: Pick<FlatType, "name" | "description">,
): Promise<FlatType> =>
	request(apiFlatClient.patch("/", changes), "flatUpdateFailed");

// The logged-in user leaves their flat. Their expenses stay in its budget.
export const leaveFlat = (): Promise<void> =>
	request(apiFlatClient.post("/leave/"), "flatLeaveFailed");
