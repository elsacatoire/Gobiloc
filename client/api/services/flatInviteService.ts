import { request } from "@/api/request";
import type { Flat, FlatInvite } from "@/types/flat";
import type { InviteCodeDTO } from "@/types/inviteCode";
import apiClient, { apiFlatClient } from "@/utils/api";

export const createFlatInvite = (): Promise<FlatInvite> =>
	request(apiFlatClient.post("/create-invite/"), "inviteFailed");

// All the codes, or none when it fails. The flat is given by its id: the session does
// not know it yet right after its creation.
export const createFlatInvites = (
	flatId: number,
	count: number,
): Promise<FlatInvite[]> =>
	request(
		apiClient.post(`/flat/${flatId}/create-invite/many/`, { count }),
		"inviteFailed",
	);

export const acceptFlatInvite = (code: InviteCodeDTO): Promise<Flat> =>
	request(apiClient.post("/accept-invite/", code), "inviteCodeFailed");
