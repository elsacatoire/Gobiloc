import { AppError } from "@/i18n/errors";
import { useSubmit } from "@/utils/useSubmit";
import { act, renderHook } from "@testing-library/react";
import type React from "react";

const press = () =>
	({ preventDefault: jest.fn() }) as unknown as React.SubmitEvent;

// A call the test ends when it wants.
const pending = () => {
	let resolve = () => {};
	let reject: (reason?: unknown) => void = () => {};
	const promise = new Promise<void>((ok, ko) => {
		resolve = ok;
		reject = ko;
	});
	return { promise, resolve, reject };
};

const read = jest.fn();
const send = jest.fn();
const render = (once?: boolean) =>
	renderHook(() => useSubmit({ read, send, once })).result;

beforeEach(() => {
	read.mockReset().mockReturnValue("Courses");
	send.mockReset().mockResolvedValue(undefined);
});

describe("useSubmit", () => {
	it("sends what was read, without reloading the page", async () => {
		const form = render();
		const event = press();

		await act(() => form.current.submit(event));

		expect(event.preventDefault).toHaveBeenCalled();
		expect(send).toHaveBeenCalledWith("Courses");
		expect(form.current).toMatchObject({ isSending: false, error: null });
	});

	it("sends once while a call is running, then can send again", async () => {
		const call = pending();
		send.mockReturnValue(call.promise);
		const form = render();

		act(() => void form.current.submit(press()));
		expect(form.current.isSending).toBe(true);
		await act(() => form.current.submit(press()));
		expect(send).toHaveBeenCalledTimes(1);

		await act(async () => call.resolve());
		expect(form.current.isSending).toBe(false);
		await act(() => form.current.submit(press()));
		expect(send).toHaveBeenCalledTimes(2);
	});

	it("gives the reason of a failure, and can be sent again", async () => {
		send.mockRejectedValueOnce(new AppError("expenseCreateFailed"));
		const form = render();

		await act(() => form.current.submit(press()));
		expect(form.current).toMatchObject({
			isSending: false,
			error: "expenseCreateFailed",
		});

		await act(() => form.current.submit(press()));
		expect(send).toHaveBeenCalledTimes(2);
		expect(form.current.error).toBeNull();
	});

	it("says which field to correct and sends nothing", () => {
		read.mockImplementation(() => {
			throw new AppError("fieldRequired");
		});
		const form = render();

		// Not awaited: the button is not blocked, even for a moment.
		act(() => void form.current.submit(press()));

		expect(form.current).toMatchObject({
			isSending: false,
			error: "fieldRequired",
		});
		expect(send).not.toHaveBeenCalled();
	});

	it("sends nothing when there is nothing to send", async () => {
		read.mockReturnValue(null);
		const form = render();

		await act(() => form.current.submit(press()));

		expect(send).not.toHaveBeenCalled();
		expect(form.current).toMatchObject({ isSending: false, error: null });
	});

	it("stays blocked after a success that opens another page", async () => {
		const form = render(true);

		await act(() => form.current.submit(press()));
		await act(() => form.current.submit(press()));

		expect(form.current.isSending).toBe(true);
		expect(send).toHaveBeenCalledTimes(1);
	});

	it("can be sent again after a failure, even when it opens a page", async () => {
		send.mockRejectedValueOnce(new AppError("expenseCreateFailed"));
		const form = render(true);

		await act(() => form.current.submit(press()));

		expect(form.current.isSending).toBe(false);
	});

	it("forgets the error when asked", async () => {
		send.mockRejectedValueOnce(new AppError("expenseCreateFailed"));
		const form = render();
		await act(() => form.current.submit(press()));

		act(() => form.current.clearError());

		expect(form.current.error).toBeNull();
	});
});
