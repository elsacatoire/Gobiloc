"use client";

import { useTranslations } from "next-intl";
import React from "react";

const TermsAndConditions = () => {
	const t = useTranslations("legal.terms");

	return (
		<>
			<div className="container mx-auto p-4 max-w-2xl">
				<h1 className="text-xl md:text-3xl font-bold mb-4">{t("title")}</h1>

				<p className="mb-4">{t("intro")}</p>

				<h2 className="text-lg md:text-xl font-semibold mb-2">
					{t("sections.acceptance.title")}
				</h2>
				<p className="mb-4">{t("sections.acceptance.p1")}</p>

				<h2 className="text-lg md:text-xl font-semibold mb-2">
					{t("sections.services.title")}
				</h2>
				<p className="mb-4">{t("sections.services.p1")}</p>

				<h2 className="text-lg md:text-xl font-semibold mb-2">
					{t("sections.use.title")}
				</h2>
				<p className="mb-4">{t("sections.use.p1")}</p>

				<h2 className="text-lg md:text-xl font-semibold mb-2">
					{t("sections.intellectualProperty.title")}
				</h2>
				<p className="mb-4">{t("sections.intellectualProperty.p1")}</p>

				<h2 className="text-lg md:text-xl font-semibold mb-2">
					{t("sections.liability.title")}
				</h2>
				<p className="mb-4">{t("sections.liability.p1")}</p>

				<h2 className="text-lg md:text-xl font-semibold mb-2">
					{t("sections.changes.title")}
				</h2>
				<p className="mb-4">{t("sections.changes.p1")}</p>

				<p className="mt-8">
					{t.rich("contact", {
						strong: (chunks) => <strong>{chunks}</strong>,
					})}
				</p>
			</div>
		</>
	);
};

export default TermsAndConditions;
