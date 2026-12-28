import { request } from "@/api/request";
import type { FlatInviteType } from "@/types/FlatType";
import type { InviteCodeDTO } from "@/types/InviteCodeType";
import apiClient, { apiFlatClient } from "@/utils/api";

// Creates an invitation code for the user's flat. Right after the flat was
// created, the session does not know its id yet: pass the one the API gave.
export const createFlatInvite = (flatId?: number): Promise<FlatInviteType> =>
	request(
		flatId === undefined
			? apiFlatClient.post("/create-invite/")
			: apiClient.post(`/flat/${flatId}/create-invite/`),
		"inviteFailed",
	);

// The logged-in user joins the flat of the code. The API answers a message
// in English that nothing shows.
export const acceptFlatInvite = async (code: InviteCodeDTO): Promise<void> => {
	await request(apiClient.post("/accept-invite/", code), "inviteCodeFailed");
};
