// The categories of a document of the flat, in the order the page shows them.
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

// The longest link the API accepts.
export const DOCUMENT_URL_MAX_LENGTH = 2000;

// The parsed link when it is one the API accepts and the page may put in an
// `href`: https only, with a host, no username or password. Null otherwise.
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

// The site a link leads to ("drive.example.com"), shown next to the link so
// that the user sees where it goes. Null for a link that is not https.
export const linkHost = (value: string): string | null =>
	parseHttpsUrl(value)?.hostname ?? null;
