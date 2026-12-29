import { changePassword } from "@/api/services/userService";
import ChangePassword from "@/app/profile/components/ChangePassword";
import { AppError } from "@/i18n/errors";
import {
	getAuthToken,
	getRefreshToken,
	saveTokens,
} from "@/utils/auth/session";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithIntl } from "./helpers/render";

jest.mock("@/api/services/userService", () => ({ changePassword: jest.fn() }));

const change = changePassword as jest.Mock;
const labels = [
	"Mot de passe actuel",
	"Nouveau mot de passe",
	"Nouveau mot de passe, encore une fois",
];
const open = () =>
	fireEvent.click(
		screen.getByRole("button", { name: "Modifier mon mot de passe" }),
	);
const fill = (...values: string[]) => {
	for (const [index, value] of values.entries()) {
		fireEvent.change(screen.getByLabelText(labels[index]), {
			target: { value },
		});
	}
	fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
};

beforeEach(() => {
	change.mockReset();
	change.mockResolvedValue({ access: "new-access", refresh: "new-refresh" });
	saveTokens("old-access", "old-refresh");
	renderWithIntl(<ChangePassword userId={4} email="jane@example.org" />);
	open();
});

describe("ChangePassword", () => {
	it("changes the password, closes and says so", async () => {
		fill("old-secret", "new-secret", "new-secret");

		expect(
			await screen.findByText(
				"Ton mot de passe est modifié. Tes autres appareils sont déconnectés.",
			),
		).toBeInTheDocument();
		expect(change).toHaveBeenCalledWith(4, "old-secret", "new-secret");
		expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	});

	it("goes on with the tokens the API answers", async () => {
		fill("old-secret", "new-secret", "new-secret");

		await waitFor(() => expect(getAuthToken()).toBe("new-access"));
		expect(getRefreshToken()).toBe("new-refresh");
	});

	it("refuses two different new passwords, without calling the API", () => {
		fill("old-secret", "new-secret", "new-secert");

		expect(screen.getByRole("alert")).toHaveTextContent(
			"Les deux nouveaux mots de passe sont différents.",
		);
		expect(change).not.toHaveBeenCalled();
	});

	it("asks for the current password", () => {
		fill("", "new-secret", "new-secret");

		expect(screen.getByRole("alert")).toBeVisible();
		expect(change).not.toHaveBeenCalled();
	});

	it("shows why the API refuses, and keeps the dialog open", async () => {
		change.mockRejectedValue(new AppError("currentPasswordWrong"));
		fill("wrong", "new-secret", "new-secret");

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Le mot de passe actuel est incorrect.",
		);
		expect(screen.getByRole("dialog")).toBeVisible();
		expect(getAuthToken()).toBe("old-access");
	});

	it("forgets what was typed when it is closed", async () => {
		fireEvent.change(screen.getByLabelText(labels[0]), {
			target: { value: "old-secret" },
		});
		fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
		await waitFor(() =>
			expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
		);
		open();

		expect(screen.getByLabelText(labels[0])).toHaveValue("");
	});
});
