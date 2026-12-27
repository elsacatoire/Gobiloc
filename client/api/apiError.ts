// The body of an error answer of the API (docs/api.md, "Errors").
export type ApiErrorBody = {
	code: string;
	detail: string;
	errors: { field: string | null; code: string; detail: string }[];
};

const isApiErrorBody = (data: unknown): data is ApiErrorBody =>
	typeof data === "object" &&
	data !== null &&
	typeof (data as ApiErrorBody).code === "string" &&
	Array.isArray((data as ApiErrorBody).errors);

// The fields an error answer of the API complains about.
export const apiErrorFields = (data: unknown): string[] =>
	isApiErrorBody(data)
		? data.errors.flatMap((error) => (error.field ? [error.field] : []))
		: [];
