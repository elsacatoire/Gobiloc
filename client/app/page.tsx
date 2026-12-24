"use client";

import { handleError } from "@/api/handleError";
import { fetchChecklists } from "@/api/services/checklistService";
import { fetchFlatshare } from "@/api/services/flatService";
import type { ChecklistType } from "@/types/ChecklistType";
import isAuth from "@/utils/auth/isAuth";
import { useAuth } from "@/utils/auth/useAuth";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import CreateFlatCard from "./components/customsComponents/home/CreateFlatCard";
import FlatInviteCard from "./components/customsComponents/home/FlatInviteCard";
import FlatNewsCard from "./components/customsComponents/home/FlatNewsCard";
import FlatmatesCard from "./components/customsComponents/home/FlatmatesCard";
import JoinFlatCard from "./components/customsComponents/home/JoinFlatCard";

const LandingPage: React.FC = () => {
	const { user, isAuthenticated } = useAuth();
	const [checklists, setChecklists] = useState<ChecklistType[]>([]);
	const [flatmates, setFlatmates] = useState<string[]>([]);
	const [isLoading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const didMountRef = useRef(false);
	const [inviteCode, setInviteCode] = useState<string | null>(null);

	useEffect(() => {
		if (isAuthenticated && user?.flat_id) {
			if (didMountRef.current) return;
			didMountRef.current = true;
			const getAllData = async () => {
				try {
					const checklists = await fetchChecklists();
					const flatshareData = await fetchFlatshare();

					if (Array.isArray(checklists)) {
						const sortedChecklists: ChecklistType[] = [...checklists].sort(
							(a, b) =>
								new Date(b.updateDate).getTime() -
								new Date(a.updateDate).getTime(),
						);
						setChecklists(sortedChecklists.slice(0, 2));
					} else {
						setError("Données reçues incorrectes pour les listes.");
					}

					if (flatshareData?.users) {
						setFlatmates(flatshareData.users.map((user) => user.username));
						const flatmates = flatshareData.users.map(
							({ user_id, username, ...rest }) => ({
								user_id,
								username,
								...rest,
							}),
						);
						localStorage.setItem("flatmates", JSON.stringify(flatmates));
					} else {
						setError("Données reçues incorrectes pour les colocataires.");
					}
				} catch (error) {
					setError(handleError(error));
				} finally {
					setLoading(false);
				}
			};
			getAllData();
			didMountRef.current = true;
		}
	}, [isAuthenticated, user?.flat_id]);

	// No flat yet: create one, or join one with an invitation code.
	if (!user?.flat_id) {
		return (
			<div className="flex flex-col gap-4 md:gap-8 md:max-w-4xl md:m-auto">
				<h1 className="text-4xl font-bold text-center">
					Bonjour <span>{user?.username}</span>
				</h1>
				<p className="text-lg text-center">
					Tu n&apos;as pas encore de colocation.
				</p>
				<CreateFlatCard />
				<JoinFlatCard inviteCode={inviteCode} setInviteCode={setInviteCode} />
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-4 md:gap-8 md:max-w-4xl md:m-auto">
			<div className="flex flex-col items-center justify-center h-full">
				<h1 className="text-4xl font-bold">
					Bonjour <span>{user?.username}</span>
				</h1>
				<p className="text-lg mb-6">Ceci est ton espace</p>

				<div className="flex flex-col gap-4 w-full">
					<>
						<FlatmatesCard flatmates={flatmates} />
						<FlatNewsCard
							checklists={checklists}
							isLoading={isLoading}
							error={error}
						/>
						<FlatInviteCard />
					</>
				</div>
			</div>
		</div>
	);
};

export default isAuth(LandingPage);
