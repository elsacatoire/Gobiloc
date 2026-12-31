"use client";

import { flatshareQuery } from "@/api/queries";
import Avatar from "@/app/components/common/Avatar";
import PageContainer from "@/app/components/common/PageContainer";
import PageStatus from "@/app/components/common/PageStatus";
import PageTitle from "@/app/components/common/PageTitle";
import TextLink from "@/app/components/common/TextLink";
import FlatmateDetails from "@/app/components/flatmates/FlatmateDetails";
import FlatmateStatusBadge from "@/app/components/flatmates/FlatmateStatusBadge";
import { Card, CardContent, CardHeader } from "@/app/components/ui/card";
import { useAuth } from "@/utils/auth/useAuth";
import withAuth from "@/utils/auth/withAuth";
import { avatarSrc } from "@/utils/avatar";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";

// The profile of a flatmate, read only: what the API gives the members of the
// flat about each other. Someone who is not in the user's flat is not found.
const FlatmatePage = () => {
	const t = useTranslations("profile.flatmate");
	const { user } = useAuth();
	const params = useParams<{ id: string }>();
	const flatmateId = Number(params.id);
	const hasFlat = Boolean(user?.flat_id);
	// No flat, no flatmate: nothing to read.
	const {
		data: flat,
		isLoading,
		error,
	} = useQuery({ ...flatshareQuery(user?.flat_id), enabled: hasFlat });
	const flatmate = flat?.users.find((mate) => mate.id === flatmateId);

	if (isLoading) {
		return <PageStatus isLoading />;
	}

	return (
		<PageContainer>
			<PageStatus error={error} />
			{!error && !flatmate && <p>{t("notFound")}</p>}
			{flatmate && (
				<Card>
					<CardHeader className="flex flex-row flex-wrap items-center gap-3 space-y-0">
						<Avatar
							src={avatarSrc(flatmate.avatar)}
							alt={t("avatarAlt", { name: flatmate.username })}
							className="w-14 h-14"
						/>
						<PageTitle>{flatmate.username}</PageTitle>
						<FlatmateStatusBadge flatmate={flatmate} withDate />
					</CardHeader>
					<CardContent>
						<FlatmateDetails flatmate={flatmate} />
					</CardContent>
				</Card>
			)}
			<TextLink href="/">{t("back")}</TextLink>
		</PageContainer>
	);
};

export default withAuth(FlatmatePage);
