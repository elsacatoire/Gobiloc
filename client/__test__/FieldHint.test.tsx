import FieldHint from "@/app/components/common/FieldHint";
import { render, screen } from "@testing-library/react";

describe("FieldHint", () => {
	it("is said with the field that names it", () => {
		render(
			<>
				<input aria-label="Montant" aria-describedby="hint" />
				<FieldHint id="hint">En francs suisses</FieldHint>
			</>,
		);

		expect(screen.getByLabelText("Montant")).toHaveAccessibleDescription(
			"En francs suisses",
		);
	});
});
