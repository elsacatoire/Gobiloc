"use client";

import Avatar from "@/app/components/common/Avatar";
import LogoLetter from "@/app/components/common/LogoLetter";
import { useAuth } from "@/utils/auth/useAuth";
import { avatarSrc } from "@/utils/avatar";
import { useTranslations } from "next-intl";
import Link from "next/link";

type HeaderMobileProps = {
	title: string;
};

const HeaderMobile = ({ title }: HeaderMobileProps) => {
	const t = useTranslations("common.header");
	const { isAuthenticated, user } = useAuth();
	const profileImgSrc = avatarSrc(user?.avatar);

	return (
		// Yellow in both themes: `light` keeps the colours that go with it.
		<div className="light flex fixed top-0 left-0 w-full shadow-md z-50 justify-between items-center bg-gradient-to-r from-brand-soft to-brand text-brand-foreground p-2 pt-[calc(0.5rem+env(safe-area-inset-top))]">
			<Link
				href="/"
				className="flex h-8 w-auto items-center justify-center rounded-full"
			>
				<LogoLetter />
			</Link>
			<p className="absolute left-1/2 font-bold transform -translate-x-1/2 text-xl sm:text-2xl">
				{title}
			</p>
			{isAuthenticated && (
				<Link href="/profile">
					<Avatar src={profileImgSrc} alt={t("profileAlt")} />
				</Link>
			)}
		</div>
	);
};

export default HeaderMobile;
