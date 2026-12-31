// The pair of tokens the API gives at login and at each refresh.
export type AuthTokens = {
	access: string;
	refresh: string;
};

export type DecodedToken = {
	token_type: string;
	exp: number;
	iat: number;
	jti: string;
	user_id: number;
	username: string;
	flat_id: number | null;
	avatar?: string;
};
