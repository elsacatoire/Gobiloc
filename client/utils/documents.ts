// Same list as `DocumentCategory` in server/api/models/document_model.py.
export const documentCategories = [
	"lease",
	"inventory",
	"insurance",
	"bill",
	"rules",
	"other",
] as const;

export type DocumentCategory = (typeof documentCategories)[number];

export const defaultDocumentCategory: DocumentCategory = "other";

export const DOCUMENT_URL_MAX_LENGTH = 2000;

// Https only, with a host, no username or password: what the page may put in an `href`.
const parseHttpsUrl = (value: string): URL | null => {
	if (!/^https:\/\//i.test(value) || /[\s\\]/.test(value)) {
		return null;
	}
	try {
		const url = new URL(value);
		return url.protocol === "https:" &&
			url.hostname &&
			!url.username &&
			!url.password
			? url
			: null;
	} catch {
		return null;
	}
};

export const isHttpsUrl = (value: string): boolean =>
	parseHttpsUrl(value) !== null;

// Shown next to the link, so that the user sees where it goes.
export const linkHost = (value: string): string | null =>
	parseHttpsUrl(value)?.hostname ?? null;
