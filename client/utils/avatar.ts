// The keys are the values the API accepts (a test compares them).
export const AVATARS: Record<string, string> = {
	avatar3: "/images/avatar3.jpg",
	avatar5: "/images/avatar5.jpg",
};

export const DEFAULT_AVATAR = "avatar3";

// The default one for an unknown key or none.
export const avatarSrc = (key?: string | null): string =>
	AVATARS[key ?? ""] ?? AVATARS[DEFAULT_AVATAR];
