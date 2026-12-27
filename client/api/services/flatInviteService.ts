import { request } from "@/api/request";
import type { FlatInviteType } from "@/types/FlatType";
import type { InviteCodeDTO } from "@/types/InviteCodeType";
import apiClient, { apiFlatClient } from "@/utils/api";

export const createFlatInvite = (): Promise<FlatInviteType> =>
	request(apiFlatClient.post("/create-invite/"), "inviteFailed");

export const acceptFlatInvite = async (
	code: InviteCodeDTO,
): Promise<string> => {
	const answer = await request<{ message: string } | undefined>(
		apiClient.post("/accept-invite/", code),
		"inviteCodeFailed",
	);
	return answer?.message as string;
};
