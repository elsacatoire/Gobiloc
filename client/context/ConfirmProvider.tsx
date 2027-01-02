"use client";

import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/app/components/ui/alert-dialog";
import { buttonVariants } from "@/app/components/ui/button";
import { useTranslations } from "next-intl";
import {
	type ReactNode,
	createContext,
	useContext,
	useRef,
	useState,
} from "react";

export type Question = {
	title: string;
	text: string;
	// What to know before answering, below the text.
	details?: ReactNode;
	// The button that says yes, with the verb of the action ("Delete").
	action: string;
};
type Confirm = (question: Question) => Promise<boolean>;

const ConfirmContext = createContext<Confirm | null>(null);

// Asks before an action that cannot be undone, and answers true for a yes:
// `if (!(await confirm({ title, text, action }))) return;`
export const useConfirm = (): Confirm => {
	const confirm = useContext(ConfirmContext);
	if (!confirm) throw new Error("useConfirm needs a ConfirmProvider");
	return confirm;
};

// The focus starts on "Cancel", Escape says no, and the focus goes back to where it was.
export const ConfirmProvider = ({ children }: { children: ReactNode }) => {
	const t = useTranslations("common.confirm");
	const [isOpen, setIsOpen] = useState(false);
	const [asked, setAsked] = useState<
		(Question & { answer: (yes: boolean) => void }) | null
	>(null);

	const askedFrom = useRef<HTMLElement | null>(null);

	const confirm: Confirm = (question) =>
		new Promise((answer) => {
			askedFrom.current = document.activeElement as HTMLElement | null;
			setAsked({ ...question, answer });
			setIsOpen(true);
		});

	const close = () => {
		// After a yes, this no comes too late: a promise keeps its first answer.
		asked?.answer(false);
		// The question stays while the dialog fades out.
		setIsOpen(false);
	};

	return (
		<ConfirmContext value={confirm}>
			{children}
			<AlertDialog open={isOpen} onOpenChange={(next) => !next && close()}>
				<AlertDialogContent
					onCloseAutoFocus={(event) => {
						// Radix knows no trigger here: without this, a keyboard user starts again from the top.
						event.preventDefault();
						askedFrom.current?.focus();
					}}
				>
					<AlertDialogHeader>
						<AlertDialogTitle>{asked?.title}</AlertDialogTitle>
						{/* All of it describes the dialog: a screen reader reads it when it opens. */}
						<AlertDialogDescription asChild className="text-hint">
							<div className="flex flex-col gap-2">
								<p>{asked?.text}</p>
								{asked?.details}
							</div>
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
						<AlertDialogAction
							className={buttonVariants({ variant: "destructive" })}
							onClick={() => asked?.answer(true)}
						>
							{asked?.action}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</ConfirmContext>
	);
};
