"use client";

import SectionTitle from "@/app/components/common/SectionTitle";
import TextLink from "@/app/components/common/TextLink";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent } from "@/app/components/ui/card";
import type { DocumentType } from "@/types/DocumentType";
import { documentCategories, linkHost } from "@/utils/documents";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type React from "react";

type DocumentListProps = {
	documents: DocumentType[];
	onEdit: (document: DocumentType) => void;
	onDelete: (document: DocumentType) => void;
};

// The documents of the flat, grouped by category. Each one is a link to
// another site, opened in a new tab; the site is named under the link.
const DocumentList: React.FC<DocumentListProps> = ({
	documents,
	onEdit,
	onDelete,
}) => {
	const t = useTranslations("documents");

	const groups = documentCategories
		.map((category) => ({
			category,
			items: documents
				.filter((document) => document.category === category)
				.sort((a, b) => a.title.localeCompare(b.title)),
		}))
		.filter((group) => group.items.length > 0);

	return (
		<div className="flex flex-col gap-3">
			{groups.map(({ category, items }) => (
				<Card key={category}>
					<CardContent className="p-3">
						<SectionTitle>{t(`categories.${category}`)}</SectionTitle>
						<ul className="flex flex-col divide-y">
							{items.map((document) => {
								const host = linkHost(document.url);
								return (
									<li key={document.id} className="flex items-start gap-2 py-2">
										<div className="min-w-0 flex-1">
											{/* A link the page cannot vouch for is shown as text. */}
											{host ? (
												<TextLink
													href={document.url}
													target="_blank"
													rel="noopener noreferrer"
													className="inline-flex items-center gap-1 break-all font-semibold"
												>
													{document.title}
													<ExternalLink
														aria-hidden="true"
														className="h-4 w-4 shrink-0"
													/>
													<span className="sr-only">{t("list.newTab")}</span>
												</TextLink>
											) : (
												<p className="font-semibold break-all">
													{document.title}
												</p>
											)}
											<p className="text-xs text-slate-700 break-all">
												{host
													? t("list.externalSite", { host })
													: t("list.invalidLink")}
											</p>
											{document.note && (
												<p className="text-sm break-words">{document.note}</p>
											)}
											{document.added_by && (
												<p className="text-xs italic text-slate-700">
													{t("list.addedBy", {
														name: document.added_by.username,
													})}
												</p>
											)}
										</div>
										<Button
											variant="outline"
											size="icon"
											aria-label={t("list.editLabel", {
												name: document.title,
											})}
											onClick={() => onEdit(document)}
										>
											<Pencil className="h-4 w-4" />
										</Button>
										<Button
											variant="destructive"
											size="icon"
											aria-label={t("list.deleteLabel", {
												name: document.title,
											})}
											onClick={() => onDelete(document)}
										>
											<Trash2 className="h-4 w-4" />
										</Button>
									</li>
								);
							})}
						</ul>
					</CardContent>
				</Card>
			))}
		</div>
	);
};

export default DocumentList;
