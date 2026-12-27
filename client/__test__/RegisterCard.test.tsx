import { RegisterCard } from "@/app/components/customsComponents/auth/RegisterCard";
import AuthContext from "@/context/AuthContext";
import apiClient from "@/utils/api";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { AxiosError, type AxiosResponse } from "axios";
import { renderWithIntl } from "./helpers/render";

const push = jest.fn();
const login = jest.fn();

jest.mock("next/navigation", () => ({
	useRouter: () => ({ push }),
}));
jest.mock("@/utils/api", () => ({
	__esModule: true,
	default: { post: jest.fn() },
}));

const post = apiClient.post as jest.Mock;

const fill = (label: string, value: string) =>
	fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = () =>
	fireEvent.click(screen.getByRole("button", { name: "Créer mon compte" }));
const fillAll = () => {
	fill("Pseudo", "jane");
	fill("E-mail", "jane@example.org");
	fill("Mot de passe", "Passw0rd!");
	fireEvent.click(screen.getByRole("checkbox"));
};

beforeEach(() => {
	renderWithIntl(
		<AuthContext.Provider
			value={{
				user: null,
				flatshare: null,
				login,
				logoutUser: jest.fn(),
				refreshUserData: jest.fn(),
				curentUserId: null,
				isReady: true,
			}}
		>
			<RegisterCard />
		</AuthContext.Provider>,
	);
});

describe("RegisterCard", () => {
	it("creates the account, then logs in with it", async () => {
		post.mockResolvedValue({ data: {} });
		login.mockResolvedValue(null);

		fillAll();
		submit();

		await waitFor(() =>
			expect(login).toHaveBeenCalledWith("jane@example.org", "Passw0rd!"),
		);
		expect(post).toHaveBeenCalledWith("/user/", {
			username: "jane",
			email: "jane@example.org",
			password: "Passw0rd!",
		});
		expect(push).not.toHaveBeenCalled();
	});

	it("opens the login page when the automatic login fails", async () => {
		post.mockResolvedValue({ data: {} });
		login.mockResolvedValue("tooManyAttempts");

		fillAll();
		submit();

		await waitFor(() => expect(push).toHaveBeenCalledWith("/login/user"));
	});

	it("does not call the server without the consent", () => {
		fill("Pseudo", "jane");
		fill("E-mail", "jane@example.org");
		fill("Mot de passe", "Passw0rd!");
		submit();

		expect(screen.getByRole("alert")).toHaveTextContent(
			"conditions générales d’utilisation",
		);
		expect(post).not.toHaveBeenCalled();
	});

	it("says that the email is already used and keeps the fields", async () => {
		post.mockRejectedValue(
			new AxiosError("Conflict", "ERR_BAD_REQUEST", undefined, undefined, {
				status: 409,
				data: {
					code: "validation_error",
					detail: "Invalid input.",
					errors: [{ field: "email", code: "email_taken", detail: "" }],
				},
			} as AxiosResponse),
		);

		fillAll();
		submit();

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Un compte existe déjà avec cette adresse e-mail.",
		);
		expect(screen.getByLabelText("E-mail")).toHaveValue("jane@example.org");
		expect(login).not.toHaveBeenCalled();
	});

	it("empties the form with Effacer", () => {
		fillAll();
		fireEvent.click(screen.getByRole("button", { name: "Effacer" }));

		expect(screen.getByLabelText("Pseudo")).toHaveValue("");
		expect(screen.getByRole("checkbox")).not.toBeChecked();
	});

	it("links to the terms and to the privacy policy", () => {
		expect(
			screen.getByRole("link", { name: "conditions générales d’utilisation" }),
		).toHaveAttribute("href", "/gobiloc/terms");
		expect(
			screen.getByRole("link", { name: "politique de confidentialité" }),
		).toHaveAttribute("href", "/gobiloc/privacy");
	});
});
