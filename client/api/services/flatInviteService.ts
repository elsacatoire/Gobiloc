import { request } from "@/api/request";
import type { Flat, FlatInvite } from "@/types/flat";
import type { InviteCodeDTO } from "@/types/inviteCode";
import apiClient, { apiFlatClient } from "@/utils/api";

// Creates an invitation code for the user's flat.
export const createFlatInvite = (): Promise<FlatInvite> =>
	request(apiFlatClient.post("/create-invite/"), "inviteFailed");

// Creates several codes in one call: all of them, or none when it fails. It is
// used right after the flat was created, when the session does not know its id
// yet: pass the one the API gave.
export const createFlatInvites = (
	flatId: number,
	count: number,
): Promise<FlatInvite[]> =>
	request(
		apiClient.post(`/flat/${flatId}/create-invite/many/`, { count }),
		"inviteFailed",
	);

// The logged-in user joins the flat of the code, which the API answers.
export const acceptFlatInvite = (code: InviteCodeDTO): Promise<Flat> =>
	request(apiClient.post("/accept-invite/", code), "inviteCodeFailed");
