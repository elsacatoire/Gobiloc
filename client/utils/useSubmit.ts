import { handleError } from "@/api/handleError";
import type { ErrorKey } from "@/i18n/errors";
import type React from "react";
import { useState } from "react";

type SubmitSteps<Values> = {
	// Reads the fields, before anything is sent. It throws an AppError for a
	// field to correct, and answers null when there is nothing to send.
	read: () => Values | null;
	// Calls the API, then does what follows a success.
	send: (values: Values) => Promise<void>;
	// True when a success opens another page: the form stays blocked until then,
	// or it could be sent again while the page loads.
	once?: boolean;
};

// What every form does when it is sent: one call at a time, and the reason when
// it fails, with the fields kept so that the user can try again.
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
