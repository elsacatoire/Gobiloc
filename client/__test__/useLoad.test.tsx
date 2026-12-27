import { AppError } from "@/i18n/errors";
import { useLoad } from "@/utils/useLoad";
import { act, renderHook, waitFor } from "@testing-library/react";
import { StrictMode } from "react";

describe("useLoad", () => {
	it("is loading, then gives the data", async () => {
		const fetcher = jest.fn().mockResolvedValue(["a"]);

		const { result } = renderHook(() => useLoad(fetcher));

		expect(result.current).toMatchObject({
			data: null,
			isLoading: true,
			error: null,
		});
		await waitFor(() => expect(result.current.isLoading).toBe(false));
		expect(result.current.data).toEqual(["a"]);
		expect(result.current.error).toBeNull();
	});

	it("gives the key of the message when the load fails", async () => {
		const fetcher = jest.fn().mockRejectedValue(new AppError("forbidden"));

		const { result } = renderHook(() => useLoad(fetcher));

		await waitFor(() => expect(result.current.isLoading).toBe(false));
		expect(result.current.error).toBe("forbidden");
		expect(result.current.data).toBeNull();
	});

	it("calls the service once, even when React runs effects twice", async () => {
		const fetcher = jest.fn().mockResolvedValue(1);

		const { result, rerender } = renderHook(() => useLoad(fetcher), {
			wrapper: StrictMode,
		});
		await waitFor(() => expect(result.current.isLoading).toBe(false));
		rerender();

		expect(fetcher).toHaveBeenCalledTimes(1);
	});

	it("waits until it is enabled", async () => {
		const fetcher = jest.fn().mockResolvedValue(1);

		const { result, rerender } = renderHook(
			({ enabled }) => useLoad(fetcher, { enabled }),
			{ initialProps: { enabled: false } },
		);

		expect(fetcher).not.toHaveBeenCalled();
		expect(result.current.isLoading).toBe(true);

		rerender({ enabled: true });

		await waitFor(() => expect(result.current.data).toBe(1));
		expect(fetcher).toHaveBeenCalledTimes(1);
	});

	it("loads again when the key changes, and keeps the data meanwhile", async () => {
		const fetcher = jest
			.fn()
			.mockResolvedValueOnce("first")
			.mockResolvedValueOnce("second");

		const { result, rerender } = renderHook(
			({ key }) => useLoad(fetcher, { key }),
			{ initialProps: { key: 1 } },
		);
		await waitFor(() => expect(result.current.data).toBe("first"));

		rerender({ key: 2 });

		expect(result.current).toMatchObject({ data: "first", isLoading: false });
		await waitFor(() => expect(result.current.data).toBe("second"));
		expect(fetcher).toHaveBeenCalledTimes(2);
	});

	it("keeps the data and gives the error when a later load fails, then forgets the error", async () => {
		const fetcher = jest
			.fn()
			.mockResolvedValueOnce("first")
			.mockRejectedValueOnce(new AppError("balanceFetchFailed"))
			.mockResolvedValueOnce("third");

		const { result, rerender } = renderHook(
			({ key }) => useLoad(fetcher, { key }),
			{ initialProps: { key: 1 } },
		);
		await waitFor(() => expect(result.current.data).toBe("first"));

		rerender({ key: 2 });
		await waitFor(() =>
			expect(result.current.error).toBe("balanceFetchFailed"),
		);
		expect(result.current.data).toBe("first");

		rerender({ key: 3 });
		await waitFor(() => expect(result.current.data).toBe("third"));
		expect(result.current.error).toBeNull();
	});

	it("drops the answer of a load that is not the last one", async () => {
		let answerFirst: (value: string) => void = () => {};
		const fetcher = jest
			.fn()
			.mockReturnValueOnce(
				new Promise<string>((resolve) => {
					answerFirst = resolve;
				}),
			)
			.mockResolvedValueOnce("second");

		const { result, rerender } = renderHook(
			({ key }) => useLoad(fetcher, { key }),
			{ initialProps: { key: 1 } },
		);
		rerender({ key: 2 });
		await waitFor(() => expect(result.current.data).toBe("second"));
		await act(async () => answerFirst("first"));

		expect(result.current.data).toBe("second");
	});

	it("lets the component change the data in place", async () => {
		const fetcher = jest.fn().mockResolvedValue([1, 2]);

		const { result } = renderHook(() => useLoad<number[]>(fetcher));
		await waitFor(() => expect(result.current.data).toEqual([1, 2]));
		act(() => result.current.setData([1]));

		expect(result.current.data).toEqual([1]);
		expect(fetcher).toHaveBeenCalledTimes(1);
	});
});
