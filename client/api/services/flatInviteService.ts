import { apiErrorKey } from "@/api/apiError";
import { AppError } from "@/i18n/errors";
import type { FlatInviteType } from "@/types/FlatType";
import type { InviteCodeDTO } from "@/types/InviteCodeType";
import apiClient from "@/utils/api";
import { apiFlatClient } from "@/utils/api";

// Creates an invitation code for the user's flat. Right after the flat was
// created, the session does not know its id yet: pass the one the API gave.
export const createFlatInvite = async (
	flatId?: number,
): Promise<FlatInviteType> => {
	try {
		const response =
			flatId === undefined
				? await apiFlatClient.post("/create-invite/")
				: await apiClient.post(`/flat/${flatId}/create-invite/`);
		return response.data as FlatInviteType;
	} catch (error) {
		throw new AppError("inviteFailed");
	}
};

export const acceptFlatInvite = async (
	code: InviteCodeDTO,
): Promise<string> => {
	try {
		const response = await apiClient.post("/accept-invite/", code);
		return response.data?.message;
	} catch (error) {
		throw new AppError(apiErrorKey(error) ?? "inviteCodeFailed");
	}
};
