"use client";

import { checklistsQuery, flatshareQuery } from "@/api/queries";
import PageContainer from "@/app/components/common/PageContainer";
import PageTitle from "@/app/components/common/PageTitle";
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
import CreateFlatCard from "./components/flat/CreateFlatCard";
import FlatInviteCard from "./components/flat/FlatInviteCard";
import FlatSetupResultCard from "./components/flat/FlatSetupResultCard";
import JoinFlatCard from "./components/flat/JoinFlatCard";
import FlatNewsCard from "./components/home/FlatNewsCard";
import FlatmatesCard from "./components/home/FlatmatesCard";

const HomePage: React.FC = () => {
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
			<PageContainer>
				<PageTitle className="text-center">{greeting}</PageTitle>
				{setupResultCard ?? (
					<p className="text-lg text-center">{t("noFlat")}</p>
				)}
				{linkCode !== null && joinCard}
				<CreateFlatCard onCreated={onFlatCreated} />
				{linkCode === null && joinCard}
			</PageContainer>
		);
	}

	return (
		<PageContainer>
			<div className="flex flex-col items-center justify-center h-full">
				<PageTitle>{greeting}</PageTitle>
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
		</PageContainer>
	);
};

export default isAuth(HomePage);
