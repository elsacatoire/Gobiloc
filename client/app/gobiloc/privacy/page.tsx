"use client";

import { useTranslations } from "next-intl";
import React from "react";

const PrivacyPolicy = () => {
	const t = useTranslations("legal.privacy");

	return (
		<>
			<div className="container mx-auto p-4 max-w-2xl">
				<h1 className="text-xl md:text-3xl font-bold mb-4">{t("title")}</h1>

				<p className="mb-4">{t("intro")}</p>

				<h2 className="text-xl font-semibold mb-2">
					{t("sections.collection.title")}
				</h2>
				<p className="mb-4">{t("sections.collection.p1")}</p>
				<p className="mb-4">{t("sections.collection.p2")}</p>
				<p className="mb-4">{t("sections.collection.p3")}</p>

				<h2 className="text-xl font-semibold mb-2">
					{t("sections.use.title")}
				</h2>
				<p className="mb-4">{t("sections.use.p1")}</p>

				<h2 className="text-xl font-semibold mb-2">
					{t("sections.sharing.title")}
				</h2>
				<p className="mb-4">{t("sections.sharing.p1")}</p>

				<h2 className="text-xl font-semibold mb-2">
					{t("sections.security.title")}
				</h2>
				<p className="mb-4">{t("sections.security.p1")}</p>

				<h2 className="text-xl font-semibold mb-2">
					{t("sections.rights.title")}
				</h2>
				<p className="mb-4">{t("sections.rights.p1")}</p>
				<p className="mb-4">{t("sections.rights.p2")}</p>

				<h2 className="text-xl font-semibold mb-2">
					{t("sections.cookies.title")}
				</h2>
				<p className="mb-4">{t("sections.cookies.p1")}</p>
				<ul className="list-disc list-inside mb-4">
					<li>{t("sections.cookies.item1")}</li>
					<li>{t("sections.cookies.item2")}</li>
					<li>{t("sections.cookies.item3")}</li>
					<li>{t("sections.cookies.item4")}</li>
				</ul>
				<p className="mb-4">{t("sections.cookies.p2")}</p>
				<p className="mb-4">{t("sections.cookies.p3")}</p>

				<h2 className="text-xl font-semibold mb-2">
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

export default PrivacyPolicy;
