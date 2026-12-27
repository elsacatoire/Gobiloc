import { apiErrorKey } from "@/api/apiError";
import { AppError } from "@/i18n/errors";
import type { FlatType } from "@/types/FlatType";
import apiClient, { apiFlatClient } from "@/utils/api";
import type { Currency } from "@/utils/currency";

export const fetchFlatshare = async (): Promise<FlatType> => {
	try {
		const response = await apiFlatClient.get("/");
		return response.data;
	} catch (error) {
		throw new AppError("flatFetchFailed");
	}
};

export const createFlat = async (flat: {
	name: string;
	description: string | null;
	// The currency of the budget created with the flat; it can be changed on
	// the budget page until the first expense.
	currency: Currency;
}): Promise<FlatType> => {
	try {
		const response = await apiClient.post("/flat/", flat);
		return response.data;
	} catch (error) {
		throw new AppError(apiErrorKey(error) ?? "flatCreateFailed");
	}
};

// The logged-in user leaves their flat. Their expenses stay in its budget.
export const leaveFlat = async (): Promise<void> => {
	try {
		await apiFlatClient.post("/leave/");
	} catch (error) {
		throw new AppError("flatLeaveFailed");
	}
};
