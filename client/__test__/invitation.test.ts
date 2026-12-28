import {
	clearPendingInvite,
	codeFromHash,
	invitationLink,
	readPendingInvite,
	savePendingInvite,
} from "@/utils/invitation";

const CODE = "kJ3v9QxT_b7LmZp2Ra-W";

describe("invitationLink", () => {
	it("puts the code in the fragment, which is not sent to a server", () => {
		const link = invitationLink(CODE, "https://gobiloc.example");

		expect(link).toBe(`https://gobiloc.example/join#${CODE}`);
		expect(new URL(link).search).toBe("");
		expect(codeFromHash(new URL(link).hash)).toBe(CODE);
	});
});

describe("codeFromHash", () => {
	it.each([
		"",
		"#",
		"#short",
		"#a b c d e f g h",
		"#<script>alert(1)</script>",
	])("finds no code in %p", (hash) => {
		expect(codeFromHash(hash)).toBeNull();
	});

	it("refuses a text that is too long to be a code", () => {
		expect(codeFromHash(`#${"a".repeat(65)}`)).toBeNull();
	});
});

describe("the pending invitation", () => {
	beforeEach(() => sessionStorage.clear());

	it("is kept for the tab, then forgotten", () => {
		expect(readPendingInvite()).toBeNull();

		savePendingInvite(CODE);
		expect(readPendingInvite()).toBe(CODE);

		clearPendingInvite();
		expect(readPendingInvite()).toBeNull();
	});

	it("ignores a stored value that is not a code", () => {
		sessionStorage.setItem("pendingInvite", "<img src=x>");

		expect(readPendingInvite()).toBeNull();
	});
});
