import { AxiosError, type AxiosResponse } from "axios";

// An error answer of the API, as axios throws it: a status, the code of the
// kind of error, and the codes of the reasons of a refused input.
export const apiError = (
	status: number,
	code: string,
	reasons: string[] = [],
	field: string | null = null,
) =>
	new AxiosError("refused", "ERR_BAD_REQUEST", undefined, undefined, {
		status,
		data: {
			code,
			detail: "An English sentence the client never shows.",
			errors: reasons.map((reason) => ({
				field,
				code: reason,
				detail: "An English sentence the client never shows.",
			})),
		},
	} as AxiosResponse);

// An answer that is not in the shape of the API (a proxy, an old server).
export const otherError = (status: number, data: unknown = "<html>") =>
	new AxiosError("refused", "ERR_BAD_REQUEST", undefined, undefined, {
		status,
		data,
	} as AxiosResponse);
