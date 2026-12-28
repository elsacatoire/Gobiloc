import { createDocument } from "@/api/services/documentService";
import { isHttpsUrl, linkHost } from "@/utils/documents";
import { apiError } from "./helpers/apiError";

jest.mock("@/utils/api", () => ({
	__esModule: true,
	default: {},
	apiFlatClient: { post: jest.fn() },
}));

const { apiFlatClient } = jest.requireMock("@/utils/api");

describe("isHttpsUrl", () => {
	it.each([
		"https://drive.example.com/file/d/abc/view?usp=sharing",
		"HTTPS://drive.example.com:8443/a#page=2",
	])("accepts %p", (url) => {
		expect(isHttpsUrl(url)).toBe(true);
	});

	it.each([
		"",
		"drive.example.com/file",
		"http://drive.example.com/file",
		"javascript:alert(1)",
		"data:text/html,<script>alert(1)</script>",
		"//drive.example.com/file",
		"https://",
		"https:drive.example.com",
		"https://drive.example.com/a b",
		"https://drive.example.com\\@evil.test/",
		"https://user:secret@drive.example.com/",
		"https://drive.example.com@evil.test/",
	])("refuses %p", (url) => {
		expect(isHttpsUrl(url)).toBe(false);
	});
});

describe("linkHost", () => {
	it("gives the site of an https link, and nothing for another link", () => {
		expect(linkHost("https://Drive.Example.com/file")).toBe(
			"drive.example.com",
		);
		expect(linkHost("javascript:alert(1)")).toBeNull();
	});
});

describe("createDocument", () => {
	const document = {
		title: "Bail",
		category: "lease" as const,
		url: "http://drive.example.com",
		note: "",
	};

	it("explains a link the API refuses", async () => {
		apiFlatClient.post.mockRejectedValue(
			apiError(400, "validation_error", ["url_not_https"], "url"),
		);

		await expect(createDocument(document)).rejects.toMatchObject({
			key: "urlNotHttps",
		});
	});

	it("has a general message when the API gives no code", async () => {
		apiFlatClient.post.mockRejectedValue(new Error("Network Error"));

		await expect(createDocument(document)).rejects.toMatchObject({
			key: "documentAddFailed",
		});
	});
});
