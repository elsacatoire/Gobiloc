"use client";

import { fetchFlatshare } from "@/api/services/flatService";
import PageStatus from "@/app/components/customsComponents/common/PageStatus";
import FlatmateDetails from "@/app/components/customsComponents/flatmates/FlatmateDetails";
import FlatmateStatusBadge from "@/app/components/customsComponents/flatmates/FlatmateStatusBadge";
import { Card, CardContent, CardHeader } from "@/app/components/ui/card";
import Avatar from "@/app/profile/components/Avatar";
import type { FlatmateType } from "@/types/FlatType";
import isAuth from "@/utils/auth/isAuth";
import { useAuth } from "@/utils/auth/useAuth";
import { avatarSrc } from "@/utils/avatar";
import { useLoad } from "@/utils/useLoad";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useParams } from "next/navigation";

// The profile of a flatmate, read only: what the API gives the members of the
// flat about each other. Someone who is not in the user's flat is not found.
function FlatmatePage() {
	const t = useTranslations("profile.flatmate");
	const { user } = useAuth();
	const params = useParams<{ id: string }>();
	const flatmateId = Number(params.id);
	const hasFlat = Boolean(user?.flat_id);
	// No flat, no flatmate: nothing to read.
	const {
		data: flatmate,
		isLoading,
		error,
	} = useLoad(
		async (): Promise<FlatmateType | null> => {
			const flat = await fetchFlatshare();
			return flat.users.find((mate) => mate.id === flatmateId) ?? null;
		},
		{ enabled: hasFlat },
	);

	if (hasFlat && isLoading) {
		return <PageStatus isLoading />;
	}

	return (
		<div className="flex flex-col gap-4 md:max-w-4xl md:m-auto">
			<PageStatus error={error} />
			{!error && !flatmate && <p>{t("notFound")}</p>}
			{flatmate && (
				<Card>
					<CardHeader className="flex flex-row flex-wrap items-center gap-3 space-y-0">
						<Avatar
							src={avatarSrc(flatmate.avatar)}
							alt={t("avatarAlt", { name: flatmate.username })}
							style="w-14 h-14"
						/>
						<h1 className="text-2xl font-semibold">{flatmate.username}</h1>
						<FlatmateStatusBadge flatmate={flatmate} withDate />
					</CardHeader>
					<CardContent>
						<FlatmateDetails flatmate={flatmate} />
					</CardContent>
				</Card>
			)}
			<Link href="/" className="text-teal-700 underline">
				{t("back")}
			</Link>
		</div>
	);
}

export default isAuth(FlatmatePage);
