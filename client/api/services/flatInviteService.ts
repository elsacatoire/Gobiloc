import { request } from "@/api/request";
import type { FlatInviteType } from "@/types/FlatType";
import type { InviteCodeDTO } from "@/types/InviteCodeType";
import apiClient, { apiFlatClient } from "@/utils/api";

export const createFlatInvite = (): Promise<FlatInviteType> =>
	request(apiFlatClient.post("/create-invite/"), "inviteFailed");

// The logged-in user joins the flat of the code. The API answers a message
// in English that nothing shows.
export const acceptFlatInvite = async (code: InviteCodeDTO): Promise<void> => {
	await request(apiClient.post("/accept-invite/", code), "inviteCodeFailed");
};
