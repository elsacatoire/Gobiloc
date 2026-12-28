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

export const acceptFlatInvite = async (
	code: InviteCodeDTO,
): Promise<string> => {
	const answer = await request<{ message: string } | undefined>(
		apiClient.post("/accept-invite/", code),
		"inviteCodeFailed",
	);
	return answer?.message as string;
};
