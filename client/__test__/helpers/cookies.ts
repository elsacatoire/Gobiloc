// Removes every cookie of the jsdom document: cookies outlive a test.
export const clearCookies = () => {
	for (const entry of document.cookie.split("; ")) {
		const name = entry.split("=")[0];
		if (name) {
			document.cookie = `${name}=; path=/; max-age=0`;
		}
	}
};
