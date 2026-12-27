import { apiErrorKey } from "@/api/apiError";
import { AppError } from "@/i18n/errors";
import type { FlatInviteType } from "@/types/FlatType";
import type { InviteCodeDTO } from "@/types/InviteCodeType";
import apiClient from "@/utils/api";
import { apiFlatClient } from "@/utils/api";

export const createFlatInvite = async (): Promise<FlatInviteType> => {
	try {
		const response = await apiFlatClient.post("/create-invite/");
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
