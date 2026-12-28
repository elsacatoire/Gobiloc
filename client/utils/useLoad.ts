import { handleError } from "@/api/handleError";
import type { ErrorKey } from "@/i18n/errors";
import { useEffect, useRef, useState } from "react";

type LoadOptions = {
	// False while the page cannot load yet (no user, no flat): nothing is asked.
	enabled?: boolean;
	// The data is loaded once per value of the key: change it to load again.
	key?: unknown;
};

// Loads the data of a page or a component with a service: one call when the
// component appears (one, even when React runs effects twice in development),
// and one more each time `key` changes. `isLoading` is true until the first
// answer; a later load keeps the data on screen. `error` is the key of the
// message of the last load, null when it worked. `setData` changes the data
// in place after an action of the user.
export const useLoad = <T>(
	fetcher: () => Promise<T>,
	{ enabled = true, key }: LoadOptions = {},
) => {
	const [data, setData] = useState<T | null>(null);
	const [isLoading, setLoading] = useState(true);
	const [error, setError] = useState<ErrorKey | null>(null);
	// The load in progress or done: an answer that is not the one of the last
	// load is dropped.
	const lastLoad = useRef<{ key: unknown } | null>(null);

	// biome-ignore lint/correctness/useExhaustiveDependencies: the fetcher is a new function at each render; `key` says when to load again
	useEffect(() => {
		if (!enabled) return;
		if (lastLoad.current && Object.is(lastLoad.current.key, key)) return;
		const load = { key };
		lastLoad.current = load;
		const isLast = () => lastLoad.current === load;

		fetcher()
			.then((result) => {
				if (!isLast()) return;
				setData(result);
				setError(null);
			})
			.catch((failure) => {
				if (isLast()) setError(handleError(failure));
			})
			.finally(() => {
				if (isLast()) setLoading(false);
			});
		// eslint-disable-next-line react-hooks/exhaustive-deps -- the fetcher is a new function at each render; `key` says when to load again
	}, [enabled, key]);

	return { data, setData, isLoading, error };
};
