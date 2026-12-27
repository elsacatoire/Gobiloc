// Intl separates digits and currency signs with non-breaking spaces, narrow
// or not depending on the ICU version: tests compare with plain spaces.
export const plainSpaces = (text: string) =>
	text.replace(/[\u00a0\u202f]/g, " ");
