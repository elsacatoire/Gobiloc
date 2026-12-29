"use client";

import { checklistsQuery, flatshareQuery } from "@/api/queries";
import isAuth from "@/utils/auth/isAuth";
import { useAuth } from "@/utils/auth/useAuth";
import { latestFirst } from "@/utils/checklists";
import {
	type FlatSetupResult,
	clearPendingInvite,
	readPendingInvite,
} from "@/utils/invitation";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import type React from "react";
import { useState } from "react";
import CreateFlatCard from "./components/customsComponents/home/CreateFlatCard";
import FlatInviteCard from "./components/customsComponents/home/FlatInviteCard";
import FlatNewsCard from "./components/customsComponents/home/FlatNewsCard";
import FlatSetupResultCard from "./components/customsComponents/home/FlatSetupResultCard";
import FlatmatesCard from "./components/customsComponents/home/FlatmatesCard";
import JoinFlatCard from "./components/customsComponents/home/JoinFlatCard";

const LandingPage: React.FC = () => {
	const { user, isAuthenticated } = useAuth();
	const t = useTranslations("home");
	const greeting = t.rich("greeting", {
		name: user?.username ?? "",
		user: (chunks) => <span>{chunks}</span>,
	});
	// The code of an invitation link opened in this tab (the /join page), if any.
	const [linkCode] = useState<string | null>(readPendingInvite);
	const [inviteCode, setInviteCode] = useState<string | null>(linkCode);
	// What the flat form has just created; kept here because the form goes
	// away as soon as the user has a flat.
	const [setupResult, setSetupResult] = useState<FlatSetupResult | null>(null);

	const onFlatCreated = (result: FlatSetupResult) => {
		// The user chose their own flat over the invitation.
		clearPendingInvite();
		setSetupResult(result);
	};
	const setupResultCard = setupResult && (
		<FlatSetupResultCard
			result={setupResult}
			onClose={() => setSetupResult(null)}
		/>
	);

	const flatId = user?.flat_id;
	const enabled = isAuthenticated && Boolean(flatId);
	const checklists = useQuery({ ...checklistsQuery(flatId), enabled });
	const flatshare = useQuery({ ...flatshareQuery(flatId), enabled });

	// No flat yet: create one, or join one with an invitation code. Someone who
	// comes from an invitation link is shown the invitation first.
	if (!user?.flat_id) {
		const joinCard = (
			<JoinFlatCard
				inviteCode={inviteCode}
				setInviteCode={setInviteCode}
				fromLink={linkCode !== null}
			/>
		);
		return (
			<div className="flex flex-col gap-4 md:gap-8 md:max-w-4xl md:m-auto">
				<h1 className="text-4xl font-bold text-center">{greeting}</h1>
				{setupResultCard ?? (
					<p className="text-lg text-center">{t("noFlat")}</p>
				)}
				{linkCode !== null && joinCard}
				<CreateFlatCard onCreated={onFlatCreated} />
				{linkCode === null && joinCard}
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
						{setupResultCard}
						<FlatmatesCard flatmates={flatshare.data?.users ?? []} />
						<FlatNewsCard
							// The two lists changed last.
							checklists={latestFirst(checklists.data ?? []).slice(0, 2)}
							isLoading={checklists.isLoading}
							error={checklists.error ?? flatshare.error}
						/>
						<FlatInviteCard />
					</>
				</div>
			</div>
		</div>
	);
};

export default isAuth(LandingPage);
