"use client";

import { handleError } from "@/api/handleError";
import { fetchFlatshare } from "@/api/services/flatService";
import PageStatus from "@/app/components/customsComponents/common/PageStatus";
import { useLoad } from "@/utils/useLoad";
import { FishSymbol, Home } from "lucide-react";
import { useTranslations } from "next-intl";

const FlatshareDetails: React.FC = () => {
	const t = useTranslations("profile");
	const { data: flatshare, isLoading, error } = useLoad(fetchFlatshare);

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
