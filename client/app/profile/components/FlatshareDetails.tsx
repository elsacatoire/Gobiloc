"use client";

import { changeData, flatshareQuery } from "@/api/queries";
import PageStatus from "@/app/components/customsComponents/common/PageStatus";
import { useAuth } from "@/utils/auth/useAuth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FishSymbol, Home } from "lucide-react";
import { useTranslations } from "next-intl";
import EditFlat from "./EditFlat";

const FlatshareDetails: React.FC = () => {
	const t = useTranslations("profile");
	const { user } = useAuth();
	const queryClient = useQueryClient();
	const query = flatshareQuery(user?.flat_id);
	const { data: flatshare, isLoading, error } = useQuery(query);

	return (
		<div>
			<PageStatus isLoading={isLoading} error={error} />
			{flatshare && (
				<div className="flex flex-col gap-3">
					<div className="flex  items-center">
						<Home className="min-w-10" />
						<p>{t("flatshare.name", { name: flatshare.name })}</p>
						<EditFlat
							flat={flatshare}
							onSaved={(saved) => changeData(queryClient, query, () => saved)}
						/>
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
