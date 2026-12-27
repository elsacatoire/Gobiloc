"use client";

import { handleError } from "@/api/handleError";
import { fetchChecklists } from "@/api/services/checklistService";
import { fetchFlatshare } from "@/api/services/flatService";
import type { ErrorKey } from "@/i18n/errors";
import type { ChecklistType } from "@/types/ChecklistType";
import type { FlatmateType } from "@/types/FlatType";
import isAuth from "@/utils/auth/isAuth";
import { useAuth } from "@/utils/auth/useAuth";
import { useTranslations } from "next-intl";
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
	const [flatmates, setFlatmates] = useState<FlatmateType[]>([]);
	const [isLoading, setLoading] = useState(true);
	const [error, setError] = useState<ErrorKey | null>(null);
	const t = useTranslations("home");
	const greeting = t.rich("greeting", {
		name: user?.username ?? "",
		user: (chunks) => <span>{chunks}</span>,
	});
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
						setError("listsInvalidData");
					}

					if (flatshareData?.users) {
						setFlatmates(flatshareData.users);
						// Names only: what a flatmate says about themself is not
						// kept in the browser.
						const names = flatshareData.users.map(({ id, username }) => ({
							id,
							username,
						}));
						localStorage.setItem("flatmates", JSON.stringify(names));
					} else {
						setError("flatmatesInvalidData");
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
				<h1 className="text-4xl font-bold text-center">{greeting}</h1>
				<p className="text-lg text-center">{t("noFlat")}</p>
				<CreateFlatCard />
				<JoinFlatCard inviteCode={inviteCode} setInviteCode={setInviteCode} />
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-4 md:gap-8 md:max-w-4xl md:m-auto">
			<div className="flex flex-col items-center justify-center h-full">
				<h1 className="text-4xl font-bold">{greeting}</h1>
				<p className="text-lg mb-6">{t("yourSpace")}</p>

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
