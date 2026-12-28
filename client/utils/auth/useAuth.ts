import AuthContext from "@/context/AuthContext";
import { useContext } from "react";

// The only way to the session from a component: the user and what changes it.
export const useAuth = () => {
	const { user, login, logoutUser, updateUser, refreshUserData, isReady } =
		useContext(AuthContext);
	const isAuthenticated = user !== null && user !== undefined;
	return {
		user,
		isAuthenticated,
		login,
		logoutUser,
		updateUser,
		refreshUserData,
		isReady,
	};
};
