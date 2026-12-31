import AuthContext from "@/context/AuthContext";
import { useContext } from "react";

export const useAuth = () => {
	const { user, login, logoutUser, updateUser, isReady } =
		useContext(AuthContext);
	const isAuthenticated = user !== null && user !== undefined;
	return {
		user,
		isAuthenticated,
		login,
		logoutUser,
		updateUser,
		isReady,
	};
};
