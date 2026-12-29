import { cn } from "@/app/lib/utils";
import Image from "next/image";
import type React from "react";

type AvatarProps = {
	src: string;
	alt: string;
	// Its size, 40 pixels when left out.
	className?: string;
};

const Avatar: React.FC<AvatarProps> = ({ src, alt, className }) => {
	return (
		<div className={cn("h-10 w-10 overflow-hidden rounded-full", className)}>
			<Image
				src={src}
				alt={alt}
				width={50}
				height={50}
				className="object-cover w-full h-full"
			/>
		</div>
	);
};

export default Avatar;
