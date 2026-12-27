"use client";

import { handleError } from "@/api/handleError";
import { fetchFlatshare } from "@/api/services/flatService";
import type { ErrorKey } from "@/i18n/errors";
import type { FlatType } from "@/types/FlatType";
import { FishSymbol, Home } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

const FlatshareDetails: React.FC = () => {
	const t = useTranslations("profile");
	const tCommon = useTranslations("common");
	const tErrors = useTranslations("errors");
	const [flatshare, setFlatshare] = useState<FlatType | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<ErrorKey | null>(null);
	const didMountRef = useRef(false);

	useEffect(() => {
		if (didMountRef.current) return;
		didMountRef.current = true;
		const getFlatshareData = async () => {
			try {
				const data = await fetchFlatshare();
				setFlatshare(data);
			} catch (err) {
				console.error(err);
				setError(handleError(err));
			} finally {
				setLoading(false);
			}
		};
		getFlatshareData();
	}, []);

	return (
		<div>
			{loading && <p>{tCommon("loading")}</p>}
			{error && <p>{tCommon("errorMessage", { message: tErrors(error) })}</p>}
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
