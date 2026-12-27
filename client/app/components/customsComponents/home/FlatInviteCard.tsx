import { Card, CardContent, CardHeader } from "../../ui/card";
import InviteCode from "./InviteCode";

const FlatInviteCard = () => {
	return (
		<Card>
			<CardHeader className="font-bold">Gérer la coloc</CardHeader>
			<CardContent className="flex flex-col gap-1 md:max-w-xl md:m-auto">
				<InviteCode />
			</CardContent>
		</Card>
	);
};

export default FlatInviteCard;
