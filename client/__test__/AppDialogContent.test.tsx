import "@testing-library/jest-dom";
import { AppDialogContent } from "@/app/components/customsComponents/common/AppDialogContent";
import { Dialog, DialogTitle } from "@/app/components/ui/dialog";
import { fireEvent, screen } from "@testing-library/react";
import { renderWithIntl } from "./helpers/render";

const renderDialog = (
	options?: Parameters<typeof renderWithIntl>[1],
	onOpenChange = jest.fn(),
) => {
	renderWithIntl(
		<Dialog open onOpenChange={onOpenChange}>
			<AppDialogContent aria-describedby={undefined}>
				<DialogTitle>Title</DialogTitle>
			</AppDialogContent>
		</Dialog>,
		options,
	);
	return onOpenChange;
};

describe("AppDialogContent", () => {
	it("names the close button in French", () => {
		renderDialog();

		expect(screen.getByRole("button", { name: "Fermer" })).toBeInTheDocument();
		expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
	});

	it("names the close button in English", () => {
		renderDialog({ locale: "en" });

		expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
	});

	it("shows its children and closes the dialog with the close button", () => {
		const onOpenChange = renderDialog();

		expect(screen.getByRole("dialog", { name: "Title" })).toBeInTheDocument();
		fireEvent.click(screen.getByRole("button", { name: "Fermer" }));

		expect(onOpenChange).toHaveBeenCalledWith(false);
	});
});
