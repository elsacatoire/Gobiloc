import type { FormerFlatmate } from "@/types/budget";
import { useTranslations } from "next-intl";

// How someone who has left the flat is named, the same everywhere: "Carol
// (ex-colocataire)", then "Ex-colocataire" once the account is deleted, with a number when
// there are several, since they are not the same person.
export const useFormerNames = () => {
	const t = useTranslations("common.formerFlatmate");

	return (people: FormerFlatmate[]) => {
		const nameless = people.filter(({ username }) => username === null);
		const formerFlatmates = people.map((person) => {
			if (person.username !== null) {
				return { ...person, username: t("named", { name: person.username }) };
			}
			const number = nameless.indexOf(person) + 1;
			return {
				...person,
				username:
					nameless.length > 1 ? t("numbered", { number }) : t("nameless"),
			};
		});
		const nameOf = (id: number | null, username: string | null) =>
			formerFlatmates.find((person) => person.id === id)?.username ??
			username ??
			t("nameless");
		return { formerFlatmates, nameOf };
	};
};
