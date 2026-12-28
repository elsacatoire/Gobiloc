// The avatars a user can pick. The keys are the values the API accepts
// (AVATAR_CHOICES in server/api/models/user_model.py; a test compares the two).
export const AVATARS: Record<string, string> = {
	avatar3: "/images/avatar3.jpg",
	avatar5: "/images/avatar5.jpg",
};

export const DEFAULT_AVATAR = "avatar3";

// The picture of a user or of a flatmate; the default one for an unknown key
// or none.
export const avatarSrc = (key?: string | null): string =>
	AVATARS[key ?? ""] ?? AVATARS[DEFAULT_AVATAR];
