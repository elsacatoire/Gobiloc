// An unsigned token with the given claims: enough for the client, which only
// decodes tokens and never checks their signature.
export const makeToken = (claims: Record<string, unknown>): string => {
	const encode = (value: unknown) =>
		Buffer.from(JSON.stringify(value)).toString("base64url");
	return `${encode({ alg: "none", typ: "JWT" })}.${encode(claims)}.signature`;
};

export const inOneHour = () => Math.floor(Date.now() / 1000) + 3600;
export const oneHourAgo = () => Math.floor(Date.now() / 1000) - 3600;
