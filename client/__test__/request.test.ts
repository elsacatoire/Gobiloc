import { request } from "@/api/request";
import { AppError } from "@/i18n/errors";
import { AxiosError } from "axios";
import { apiError, otherError } from "./helpers/apiError";

describe("request", () => {
	it("returns the data of the answer", async () => {
		await expect(
			request(Promise.resolve({ data: { id: 1 } }), "unknown"),
		).resolves.toEqual({ id: 1 });
	});

	it("throws the key of the reason the API gives", async () => {
		const refused = Promise.reject(
			apiError(400, "validation_error", ["payer_not_in_flat"], "user"),
		);

		await expect(request(refused, "expenseCreateFailed")).rejects.toEqual(
			new AppError("payerNotInFlat"),
		);
	});

	it("throws the key of the kind of error when there is no reason", async () => {
		const refused = Promise.reject(apiError(403, "not_flat_member"));

		await expect(request(refused, "listsFetchFailed")).rejects.toMatchObject({
			name: "AppError",
			key: "forbidden",
		});
	});

	it.each([
		["the server does not answer", new AxiosError("Network Error")],
		["the answer is not in the shape of the API", otherError(502)],
		["the API sends a code this client does not know", apiError(418, "teapot")],
		["the call fails before it is sent", new AppError("noFlat")],
	])("throws the fallback key when %s", async (_case, error) => {
		await expect(
			request(Promise.reject(error), "listsFetchFailed"),
		).rejects.toMatchObject({ name: "AppError", key: "listsFetchFailed" });
	});
});
