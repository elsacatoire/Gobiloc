// The invitation link: the address that opens Gobiloc with an invitation code.
// The code travels in the fragment (`/join#<code>`), which a browser sends
// neither to the server nor to another site in the `Referer` header.

const PENDING_KEY = "pendingInvite";

// The shape of a code of the API (20 URL-safe characters), with some margin.
const CODE_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

// What one line of the flat form became: the invitation of a person. `code` is
// null when the invitation could not be created.
export type SetupInvitation = {
	// The name the creator of the flat typed. It never leaves the browser.
	name: string;
	code: string | null;
};

// What the flat form created, shown once to the user.
export type FlatSetupResult = {
	flatName: string;
	invitations: SetupInvitation[];
};

export const invitationLink = (code: string, origin: string): string =>
	`${origin}/join#${code}`;

// The code of an invitation link, from the fragment of its address
// (`location.hash`). Null when it does not look like a code.
export const codeFromHash = (hash: string): string | null => {
	const code = hash.replace(/^#/, "");
	return CODE_PATTERN.test(code) ? code : null;
};

// The code of the link the person opened, kept for this tab until they have
// an account and accept: sessionStorage is emptied when the tab is closed.
export const savePendingInvite = (code: string): void => {
	try {
		sessionStorage.setItem(PENDING_KEY, code);
	} catch {
		// No storage (private mode): the person types the code instead.
	}
};

export const readPendingInvite = (): string | null => {
	try {
		return codeFromHash(sessionStorage.getItem(PENDING_KEY) ?? "");
	} catch {
		return null;
	}
};

export const clearPendingInvite = (): void => {
	try {
		sessionStorage.removeItem(PENDING_KEY);
	} catch {
		// Nothing to clear.
	}
};
