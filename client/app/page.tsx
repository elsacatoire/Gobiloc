"use client";

import { fetchChecklists } from "@/api/services/checklistService";
import { fetchFlatshare } from "@/api/services/flatService";
import { AppError } from "@/i18n/errors";
import isAuth from "@/utils/auth/isAuth";
import { useAuth } from "@/utils/auth/useAuth";
import { useLoad } from "@/utils/useLoad";
import { useTranslations } from "next-intl";
import type React from "react";
import { useState } from "react";
import CreateFlatCard from "./components/customsComponents/home/CreateFlatCard";
import FlatInviteCard from "./components/customsComponents/home/FlatInviteCard";
import FlatNewsCard from "./components/customsComponents/home/FlatNewsCard";
import FlatmatesCard from "./components/customsComponents/home/FlatmatesCard";
import JoinFlatCard from "./components/customsComponents/home/JoinFlatCard";

const LandingPage: React.FC = () => {
	const { user, isAuthenticated } = useAuth();
	const t = useTranslations("home");
	const greeting = t.rich("greeting", {
		name: user?.username ?? "",
		user: (chunks) => <span>{chunks}</span>,
	});
	const [inviteCode, setInviteCode] = useState<string | null>(null);
	const { data, isLoading, error } = useLoad(
		async () => {
			const checklists = await fetchChecklists();
			const flatshareData = await fetchFlatshare();
			if (!Array.isArray(checklists)) {
				throw new AppError("listsInvalidData");
			}
			if (!flatshareData?.users) {
				throw new AppError("flatmatesInvalidData");
			}
			// The two lists changed last.
			const latest = [...checklists]
				.sort(
					(a, b) =>
						new Date(b.updateDate).getTime() - new Date(a.updateDate).getTime(),
				)
				.slice(0, 2);
			return { checklists: latest, flatmates: flatshareData.users };
		},
		{ enabled: isAuthenticated && Boolean(user?.flat_id) },
	);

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
						<FlatmatesCard flatmates={data?.flatmates ?? []} />
						<FlatNewsCard
							checklists={data?.checklists ?? []}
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
