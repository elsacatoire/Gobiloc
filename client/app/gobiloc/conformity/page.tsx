"use client";

import { useTranslations } from "next-intl";
import React from "react";

const ConformityPage = () => {
	const t = useTranslations("legal.conformity");

	return (
		<>
			<div className="container mx-auto p-4 max-w-2xl">
				<h1 className="text-3xl font-bold mb-6">{t("title")}</h1>

				<section className="mb-8">
					<h2 className="text-2xl font-semibold mb-4">
						{t("sections.rgesn.title")}
					</h2>
					<p className="mb-4">{t("sections.rgesn.p1")}</p>
					<ul className="list-disc list-inside mb-4">
						<li>{t("sections.rgesn.item1")}</li>
						<li>{t("sections.rgesn.item2")}</li>
						<li>{t("sections.rgesn.item3")}</li>
						<li>{t("sections.rgesn.item4")}</li>
						<li>{t("sections.rgesn.item5")}</li>
					</ul>
					<p>{t("sections.rgesn.p2")}</p>
				</section>

				<section className="mb-8">
					<h2 className="text-2xl font-semibold mb-4">
						{t("sections.rgaa.title")}
					</h2>
					<p className="mb-4">{t("sections.rgaa.p1")}</p>
					<ul className="list-disc list-inside mb-4">
						<li>{t("sections.rgaa.item1")}</li>
						<li>{t("sections.rgaa.item2")}</li>
						<li>{t("sections.rgaa.item3")}</li>
						<li>{t("sections.rgaa.item4")}</li>
						<li>{t("sections.rgaa.item5")}</li>
						<li>{t("sections.rgaa.item6")}</li>
					</ul>
					<p>{t("sections.rgaa.p2")}</p>
				</section>

				<section>
					<h2 className="text-2xl font-semibold mb-4">
						{t("sections.commitment.title")}
					</h2>
					<p>
						{t.rich("sections.commitment.p1", {
							strong: (chunks) => <strong>{chunks}</strong>,
						})}
					</p>
				</section>
			</div>
		</>
	);
};

export default ConformityPage;
