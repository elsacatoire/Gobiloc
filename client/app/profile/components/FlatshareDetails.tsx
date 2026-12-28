"use client";

import { flatshareQuery } from "@/api/queries";
import PageStatus from "@/app/components/customsComponents/common/PageStatus";
import { useAuth } from "@/utils/auth/useAuth";
import { useQuery } from "@tanstack/react-query";
import { FishSymbol, Home } from "lucide-react";
import { useTranslations } from "next-intl";

const FlatshareDetails: React.FC = () => {
	const t = useTranslations("profile");
	const { user } = useAuth();
	const {
		data: flatshare,
		isLoading,
		error,
	} = useQuery(flatshareQuery(user?.flat_id));

	return (
		<div>
			<PageStatus isLoading={isLoading} error={error} />
			{flatshare && (
				<div className="flex flex-col gap-3">
					<div className="flex  items-center">
						<Home className="min-w-10" />
						<p>{t("flatshare.name", { name: flatshare.name })}</p>
					</div>
					<div className="flex  items-center">
						<FishSymbol className="min-w-10" />
						<p>
							{t("flatshare.description", {
								description: flatshare.description ?? "",
							})}
						</p>
					</div>
				</div>
			)}
		</div>
	);
};

export default FlatshareDetails;
