import { apiErrorKey, apiErrorKeys } from "@/api/apiError";
import { handleError } from "@/api/handleError";
import { locales } from "@/i18n/config";
import { AppError } from "@/i18n/errors";
import { getMessages } from "@/i18n/messages";
import { AxiosError } from "axios";
import { apiError, otherError } from "./helpers/apiError";

describe("handleError", () => {
	it("keeps the key of an error thrown by a service", () => {
		expect(handleError(new AppError("listsFetchFailed"))).toBe(
			"listsFetchFailed",
		);
	});

	it("says when the server does not answer", () => {
		expect(handleError(new AxiosError("Network Error"))).toBe(
			"serverUnreachable",
		);
	});

	it("translates the code of the kind of error", () => {
		expect(handleError(apiError(403, "not_flat_member"))).toBe("forbidden");
		expect(handleError(apiError(404, "flat_not_found"))).toBe("notFound");
		expect(handleError(apiError(401, "token_not_valid"))).toBe(
			"sessionExpired",
		);
		expect(handleError(apiError(500, "server_error"))).toBe("serverError");
	});

	it("prefers the reason of a refused input to its kind", () => {
		expect(
			handleError(apiError(400, "validation_error", ["already_in_flat"])),
		).toBe("alreadyInFlat");
		expect(
			handleError(
				apiError(400, "validation_error", ["invitation_expired"], "code"),
			),
		).toBe("invitationExpired");
	});

	it("shows the first reason that has a text", () => {
		expect(
			handleError(
				apiError(400, "validation_error", [
					"brand_new_code",
					"password_too_common",
					"password_entirely_numeric",
				]),
			),
		).toBe("passwordTooCommon");
	});

	it("uses the kind when no reason is known", () => {
		expect(
			handleError(apiError(400, "validation_error", ["brand_new_code"])),
		).toBe("invalidInput");
	});

	it("reads the code, not the status", () => {
		expect(handleError(apiError(400, "throttled"))).toBe("tooManyAttempts");
	});

	it.each([
		[403, "forbidden"],
		[404, "notFound"],
		[429, "tooManyAttempts"],
		[400, "unknown"],
		[500, "unknown"],
	])(
		"falls back to the message of status %i for an unknown code",
		(status, key) => {
			expect(handleError(apiError(status, "brand_new_code"))).toBe(key);
			expect(handleError(otherError(status))).toBe(key);
			expect(handleError(otherError(status, { detail: "Old shape." }))).toBe(
				key,
			);
		},
	);

	it("does not take a property of every object for a code", () => {
		expect(handleError(apiError(400, "toString", ["constructor"]))).toBe(
			"unknown",
		);
	});

	it("has a general message for anything else", () => {
		expect(handleError(new Error("boom"))).toBe("unknown");
		expect(handleError("boom")).toBe("unknown");
	});
});

describe("apiErrorKey", () => {
	it("is null for what is not an answer of the API", () => {
		expect(apiErrorKey(new Error("boom"))).toBeNull();
		expect(apiErrorKey(new AxiosError("Network Error"))).toBeNull();
		expect(apiErrorKey(otherError(502))).toBeNull();
	});
});

describe("apiErrorKeys", () => {
	it.each(locales)("maps every code to a text of the %s catalog", (locale) => {
		const texts: Record<string, string> = getMessages(locale).errors;

		for (const [code, key] of Object.entries(apiErrorKeys)) {
			expect([code, texts[key]]).toEqual([code, expect.any(String)]);
		}
	});
});
