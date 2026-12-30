"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import type React from "react";
import { useEffect } from "react";
import { useAuth } from "./useAuth";

// Guard for private pages: shows the page to a logged-in user, sends anyone
// else to /login. It waits until the stored session has been read, so that a
// reload does not log the user out.
const withAuth = <P extends object>(
	WrappedComponent: React.ComponentType<P>,
) => {
	const AuthenticatedComponent = (props: P) => {
		const t = useTranslations("auth");
		const router = useRouter();
		const { isAuthenticated, isReady } = useAuth();

		useEffect(() => {
			if (isReady && !isAuthenticated) {
				router.push("/login");
			}
		}, [isReady, isAuthenticated, router]);

		if (!isReady) {
			return null;
		}
		if (!isAuthenticated) {
			return <p>{t("redirecting")}</p>;
		}

		return <WrappedComponent {...props} />;
	};
	return AuthenticatedComponent;
};

export default withAuth;
