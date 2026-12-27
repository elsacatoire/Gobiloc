import { handleError } from "@/api/handleError";
import { createFlatInvite } from "@/api/services/flatInviteService";
import { Copy, Mail } from "lucide-react";
import { useState } from "react";
import { Button } from "../../ui/button";

type InviteCodeProps = {
	className?: string;
};

// A button that creates an invitation code for the user's flat, then shows
// the code with a way to copy it.
const InviteCode: React.FC<InviteCodeProps> = ({ className = "w-full" }) => {
	const [inviteCode, setInviteCode] = useState<string | null>(null);
	const [copied, setCopied] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const handleInvite = async () => {
		setError(null);
		try {
			const invite = await createFlatInvite();
			setInviteCode(invite.code);
		} catch (error) {
			setError(handleError(error));
		}
	};

	const handleCopy = async () => {
		if (!inviteCode) return;
		try {
			await navigator.clipboard.writeText(inviteCode);
			setCopied(true);
			setTimeout(() => setCopied(false), 5000);
		} catch {
			setError("La copie a échoué : sélectionne le code pour le copier.");
		}
	};

	if (!inviteCode) {
		return (
			<div className={className}>
				<Button className="w-full" onClick={handleInvite}>
					<Mail className="min-w-10" />
					Inviter à rejoindre
				</Button>
				{error && (
					<p className="text-red-500 text-sm" role="alert">
						{error}
					</p>
				)}
			</div>
		);
	}

	return (
		<div className={`flex flex-col text-center text-sm ${className}`}>
			<p>
				Voici le code d&lsquo;invitation :{" "}
				<span className="font-bold select-all">{inviteCode}</span>
			</p>
			<p>Il est valable 7 jours</p>
			<Button className="mt-2 flex items-center" onClick={handleCopy}>
				<Copy className="mr-2" />
				{copied ? "Copié !" : "Copier le code"}
			</Button>
			{error && (
				<p className="text-red-500" role="alert">
					{error}
				</p>
			)}
		</div>
	);
};

export default InviteCode;
