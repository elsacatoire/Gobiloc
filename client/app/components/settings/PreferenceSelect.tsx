"use client";

import { handleError } from "@/api/handleError";
import { savePreferences } from "@/api/services/userService";
import ErrorMessage from "@/app/components/common/ErrorMessage";
import Select from "@/app/components/common/Select";
import { cn } from "@/app/lib/utils";
import type { ErrorKey } from "@/i18n/errors";
import { useAuth } from "@/utils/auth/useAuth";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

type PreferenceSelectProps<Value extends string> = {
	label: string;
	value: Value;
	options: { value: Value; label: string; lang?: string }[];
	// Writes the choice in its cookie.
	writeCookie: (value: Value) => void;
	// The choice, as the account keeps it.
	toPreferences: (value: Value) => Parameters<typeof savePreferences>[1];
	className?: string;
	// Called with the choice of the user (the registration form keeps it for the
	// new account).
	onChosen?: (value: Value) => void;
};

// A choice about how the interface speaks. It is kept in a cookie, which the
// server reads to render the pages, and in the account of a logged-in user, who
// finds it on their other devices.
const PreferenceSelect = <Value extends string>({
	label,
	value,
	options,
	writeCookie,
	toPreferences,
	className,
	onChosen,
}: PreferenceSelectProps<Value>) => {
	const router = useRouter();
	const id = useId();
	const { user } = useAuth();
	const [error, setError] = useState<ErrorKey | null>(null);

	const change = (next: Value) => {
		writeCookie(next);
		// Asks the server for the page again, with the new choice.
		router.refresh();
		onChosen?.(next);
		setError(null);
		if (user) {
			// The cookie already applies: a failed save does not undo the choice.
			savePreferences(user.user_id, toPreferences(next)).catch((failure) =>
				setError(handleError(failure)),
			);
		}
	};

	return (
		<div className={cn("flex flex-wrap items-center gap-2", className)}>
			<label htmlFor={id}>{label}</label>
			<Select
				id={id}
				value={value}
				onChange={(event) => change(event.target.value as Value)}
				className="h-8 w-auto px-2 py-1"
			>
				{options.map((option) => (
					<option key={option.value} value={option.value} lang={option.lang}>
						{option.label}
					</option>
				))}
			</Select>
			<ErrorMessage error={error} className="w-full text-center" />
		</div>
	);
};

export default PreferenceSelect;
