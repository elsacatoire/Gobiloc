import type { DecodedToken } from "@/types/TokenType";
import type { UserType } from "@/types/UserType";
import { inOneHour } from "../helpers/token";

// The objects the tests share: one builder per type, with what a test wants
// to be different given as `overrides`. A type that changes breaks this
// folder, not every test.

// The logged-in user as the session keeps them: the claims of the token.
export const aSessionUser = (
	overrides: Partial<DecodedToken> = {},
): DecodedToken => ({
	token_type: "access",
	exp: inOneHour(),
	iat: 0,
	jti: "1",
	user_id: 4,
	username: "jane",
	flat_id: 2,
	...overrides,
});

// The account of the same user as the API sends it (`GET /user/`), without
// the optional data of the profile.
export const aUser = (overrides: Partial<UserType> = {}): UserType => ({
	username: "jane",
	email: "jane@example.org",
	date_joined: "2026-01-01T00:00:00Z",
	flat_share_id: 2,
	avatar: "avatar3",
	...overrides,
});
