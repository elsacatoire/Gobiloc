// A catalog, or a part of one: texts, grouped under keys.
export type Catalog = { [key: string]: string | Catalog };

// The same keys as T, all optional: what an overlay may hold.
export type Overlay<T> = {
	[K in keyof T]?: T[K] extends string ? string : Overlay<T[K]>;
};

// The base catalog with the texts of the overlay over it, key by key. A key
// the overlay does not have keeps the base text. Neither argument is changed.
export const mergeCatalog = <T extends Catalog>(
	base: T,
	overlay: Overlay<T>,
): T => {
	const merged: Catalog = { ...base };

	for (const [key, value] of Object.entries(overlay as Catalog)) {
		const current = merged[key];
		merged[key] =
			typeof value === "string" || typeof current !== "object"
				? value
				: mergeCatalog(current, value);
	}
	return merged as T;
};
