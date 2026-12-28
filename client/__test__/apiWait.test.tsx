import { handleError } from "@/api/handleError";
import { login } from "@/api/services/authService";
import WakeUpNotice from "@/app/components/customsComponents/common/WakeUpNotice";
import apiClient, { apiFlatClient, apiPublicClient } from "@/utils/api";
import {
	API_TIMEOUT_MS,
	WAKE_UP_NOTICE_DELAY_MS,
	WAKE_UP_NOTICE_MIN_DISPLAY_MS,
} from "@/utils/apiWait";
import { act, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import {
	AxiosError,
	type AxiosResponse,
	type InternalAxiosRequestConfig,
} from "axios";
import { renderWithIntl } from "./helpers/render";

const NOTICE_FR =
	"Gobiloc se réveille. Pour économiser de l’énergie, l’application s’éteint quand personne ne l’utilise. Encore quelques secondes…";
const NOTICE_EN =
	"Gobiloc is waking up. To save energy, the app turns off when nobody uses it. A few more seconds…";

// An API that answers after `delay` ms.
const answersAfter =
	(delay: number, data: unknown = {}) =>
	(config: InternalAxiosRequestConfig) =>
		new Promise<AxiosResponse>((resolve) =>
			setTimeout(
				() =>
					resolve({ data, status: 200, statusText: "OK", headers: {}, config }),
				delay,
			),
		);

// An API that never answers: the request ends with the timeout of the
// client, like in a browser.
const neverAnswers = (config: InternalAxiosRequestConfig) =>
	new Promise<AxiosResponse>((_, reject) =>
		setTimeout(
			() =>
				reject(
					new AxiosError(
						`timeout of ${config.timeout}ms exceeded`,
						AxiosError.ECONNABORTED,
						config,
					),
				),
			config.timeout,
		),
	);

const wait = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

const notice = () => screen.getByRole("status");

beforeEach(() => {
	jest.useFakeTimers();
	localStorage.clear();
});

afterEach(async () => {
	// Lets the notice of a test leave before the next one.
	await wait(API_TIMEOUT_MS + WAKE_UP_NOTICE_MIN_DISPLAY_MS);
	jest.useRealTimers();
});

describe("an API that answers fast", () => {
	it("never shows the notice", async () => {
		apiClient.defaults.adapter = answersAfter(WAKE_UP_NOTICE_DELAY_MS - 1);
		renderWithIntl(<WakeUpNotice />);

		const call = apiClient.get("/user/");
		await wait(WAKE_UP_NOTICE_DELAY_MS - 1);
		await call;
		await wait(WAKE_UP_NOTICE_DELAY_MS);

		expect(notice()).toBeEmptyDOMElement();
	});
});

describe("an API that answers late", () => {
	it("shows the notice after the delay, then gives the answer", async () => {
		apiClient.defaults.adapter = answersAfter(60_000, { username: "jane" });
		renderWithIntl(<WakeUpNotice />);

		const call = apiClient.get("/user/");
		await wait(WAKE_UP_NOTICE_DELAY_MS - 1);
		expect(notice()).toBeEmptyDOMElement();

		await wait(1);
		expect(notice()).toHaveTextContent(NOTICE_FR);

		await wait(60_000 - WAKE_UP_NOTICE_DELAY_MS);
		await expect(call).resolves.toMatchObject({ data: { username: "jane" } });
		expect(notice()).toBeEmptyDOMElement();
	});

	it("says it in English", async () => {
		apiClient.defaults.adapter = answersAfter(10_000);
		renderWithIntl(<WakeUpNotice />, { locale: "en" });

		void apiClient.get("/user/");
		await wait(WAKE_UP_NOTICE_DELAY_MS);

		expect(notice()).toHaveTextContent(NOTICE_EN);
	});

	it("logs in without an error and without a second call", async () => {
		const tokens = { access: "access-1", refresh: "refresh-1" };
		const adapter = jest.fn(answersAfter(60_000, tokens));
		apiPublicClient.defaults.adapter = adapter;
		renderWithIntl(<WakeUpNotice />);

		const call = login("jane@example.org", "Passw0rd!");
		await wait(WAKE_UP_NOTICE_DELAY_MS);
		expect(notice()).toHaveTextContent(NOTICE_FR);

		await wait(60_000);
		await expect(call).resolves.toEqual(tokens);
		expect(adapter).toHaveBeenCalledTimes(1);
		expect(notice()).toBeEmptyDOMElement();
	});

	it("covers the routes of the flat", async () => {
		localStorage.setItem("user", JSON.stringify({ flat_id: 2 }));
		apiFlatClient.defaults.adapter = answersAfter(10_000);
		renderWithIntl(<WakeUpNotice />);

		void apiFlatClient.get("/todo/");
		await wait(WAKE_UP_NOTICE_DELAY_MS);

		expect(notice()).toHaveTextContent(NOTICE_FR);
	});

	it("keeps the notice long enough to be read", async () => {
		apiClient.defaults.adapter = answersAfter(WAKE_UP_NOTICE_DELAY_MS + 100);
		renderWithIntl(<WakeUpNotice />);

		const call = apiClient.get("/user/");
		await wait(WAKE_UP_NOTICE_DELAY_MS + 100);
		// The answer is there: the page does not wait for the notice.
		await call;
		expect(notice()).toHaveTextContent(NOTICE_FR);

		await wait(WAKE_UP_NOTICE_MIN_DISPLAY_MS - 101);
		expect(notice()).toHaveTextContent(NOTICE_FR);
		await wait(1);
		expect(notice()).toBeEmptyDOMElement();
	});

	it("stays while another request still waits", async () => {
		apiClient.defaults.adapter = answersAfter(10_000);
		apiPublicClient.defaults.adapter = answersAfter(30_000);
		renderWithIntl(<WakeUpNotice />);

		void apiClient.get("/user/");
		void apiPublicClient.get("/token/");
		await wait(20_000);
		expect(notice()).toHaveTextContent(NOTICE_FR);

		await wait(10_000);
		expect(notice()).toBeEmptyDOMElement();
	});
});

describe("an API that does not answer", () => {
	it("gives up after the timeout: the error replaces the notice", async () => {
		apiClient.defaults.adapter = neverAnswers;
		renderWithIntl(<WakeUpNotice />);

		const call = apiClient.get("/user/").catch((error) => error);
		await wait(API_TIMEOUT_MS - 1);
		expect(notice()).toHaveTextContent(NOTICE_FR);

		await wait(1);
		expect(handleError(await call)).toBe("serverUnreachable");
		expect(notice()).toBeEmptyDOMElement();
	});

	it("gives the login its own error", async () => {
		apiPublicClient.defaults.adapter = neverAnswers;
		renderWithIntl(<WakeUpNotice />);

		const call = login("jane@example.org", "Passw0rd!").catch((error) => error);
		await wait(API_TIMEOUT_MS);

		expect(handleError(await call)).toBe("loginServerUnreachable");
		expect(notice()).toBeEmptyDOMElement();
	});

	it("takes the notice away at once when the network fails", async () => {
		apiClient.defaults.adapter = (config) =>
			new Promise((_, reject) =>
				setTimeout(
					() => reject(new AxiosError("Network Error", "ERR_NETWORK", config)),
					WAKE_UP_NOTICE_DELAY_MS + 100,
				),
			);
		renderWithIntl(<WakeUpNotice />);

		const call = apiClient.get("/user/").catch((error) => error);
		await wait(WAKE_UP_NOTICE_DELAY_MS + 100);

		expect(handleError(await call)).toBe("serverUnreachable");
		expect(notice()).toBeEmptyDOMElement();
	});
});
