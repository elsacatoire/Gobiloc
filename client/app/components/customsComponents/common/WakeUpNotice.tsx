"use client";

import { isApiWaking, subscribeToApiWait } from "@/utils/apiWait";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";

// Says that the API is starting, while a request waits for it
// (utils/apiWait.ts). Mounted once, in AppShell: no page shows it itself.
// <output> has the role "status": a screen reader announces the text when it
// comes, and the region is always there for that.
const WakeUpNotice = () => {
	const t = useTranslations("common");
	const isWaking = useSyncExternalStore(
		subscribeToApiWait,
		isApiWaking,
		() => false,
	);
	return (
		<output className="pointer-events-none fixed inset-x-4 top-[calc(5rem+env(safe-area-inset-top))] z-40 flex justify-center md:top-24">
			{isWaking && (
				<p className="max-w-md rounded-md border border-slate-300 bg-white p-4 text-center text-sm text-gray-800 shadow-md">
					{t("wakeUp")}
				</p>
			)}
		</output>
	);
};

export default WakeUpNotice;
