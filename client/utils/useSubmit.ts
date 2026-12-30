import { handleError } from "@/api/handleError";
import type { ErrorKey } from "@/i18n/errors";
import type React from "react";
import { useState } from "react";

type SubmitSteps<Values> = {
	// Throws an AppError for a field to correct; null when there is nothing to send.
	read: () => Values | null;
	send: (values: Values) => Promise<void>;
	// A success opens another page: the form stays blocked until it does.
	once?: boolean;
};

export const useSubmit = <Values>({
	read,
	send,
	once = false,
}: SubmitSteps<Values>) => {
	const [error, setError] = useState<ErrorKey | null>(null);
	const [isSending, setIsSending] = useState(false);

	const submit = async (event: React.SubmitEvent) => {
		event.preventDefault();
		if (isSending) return;
		setError(null);
		let values: Values | null;
		try {
			values = read();
		} catch (refusal) {
			setError(handleError(refusal));
			return;
		}
		if (values === null) return;
		setIsSending(true);
		try {
			await send(values);
		} catch (failure) {
			setError(handleError(failure));
			setIsSending(false);
			return;
		}
		if (!once) setIsSending(false);
	};

	return { submit, isSending, error, clearError: () => setError(null) };
};
