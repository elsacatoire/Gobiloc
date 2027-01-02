# Design: the documents of the flat

Issue [#202](https://github.com/elsacatoire/Gobiloc/issues/202). A place where the flatmates
find the documents of the flat share: the lease, the inventory, the insurance certificate, the
bills. Gobiloc cannot offer storage, so the first version is a tidy list of **links** to files
the flatmates keep in their own private storage (a drive, a cloud folder).

## The principle

Gobiloc stores the link and what the flatmates say about it (a name, a category, a note). It
never stores, reads, copies or previews the file. Who can open the file is decided by the
sharing settings of the storage it is in, not by Gobiloc: a flatmate who has the link but no
access to the folder sees the refusal of the storage.

## The model

`Document` (`server/api/models/document_model.py`), one row per link.

| Field | Content |
|---|---|
| `flat_share` | The flat. `CASCADE`: the links go with the flat |
| `title` | The name shown in the list, 100 characters at most |
| `category` | One of a closed list, `other` by default |
| `url` | The link, `https://` only, 2000 characters at most |
| `note` | Optional, 255 characters at most |
| `added_by` | The flatmate who added the link. `SET_NULL`: the link outlives the account |
| `created_at`, `updated_at` | Set by the server |

Categories (`DocumentCategory`): `lease` (lease and contracts), `inventory`, `insurance`,
`bill` (bills and invoices), `rules` (house rules), `other`. The list is closed so that the
page can group the links and translate the headings; a free label would need neither.

## The API

`flat/{flat_id}/document/` and `flat/{flat_id}/document/{id}/`, a plain viewset like the
checklists: list, create, read, update, delete ([api.md](../api.md#documents)).

## The rules

- **Members only.** `IsFlatMember`, as on every route of a flat: another flat answers 403
  `not_flat_member`, an unknown flat 404 `flat_not_found`, a document of another flat under
  the user's own flat 404 `not_found`. The flat comes from the URL and the author is the
  logged-in user; neither is read from the body.
- **Any member can add, change and delete any link**, not only its author. The flat has no
  roles today, a lease belongs to everyone, and a link whose author left must stay editable.
  `added_by` is information, not ownership.
- **The author is named as long as the account exists.** Once they have left the flat, the page shows
  "Carol (ex-colocataire)", like on the expenses, then "Ex-colocataire" once the account is deleted
  (`added_by: null`). Decided on 2026-12-31 ([decisions](../decisions.md)): before, the name was hidden
  after a departure.
- **The link is checked as text, strictly.** It must start with `https://` and name a host.
  `http:` is refused (the address of a private document would travel in clear), and so is any
  other scheme (`javascript:`, `data:`, `file:`…), since the link ends in an `href`. Also
  refused: a space or a control character, a backslash, a username or a password before the
  host (`https://drive.example@evil.test/` shows one site and opens another), a port that is
  not a number. A refused scheme has its own error code, `url_not_https`, so that the form
  can say what to do.
- **The server never requests the link.** No check that it answers, no title or icon fetched,
  no preview: a server that fetches addresses given by users can be used to reach internal
  addresses (SSRF), and it would read private documents it has no business reading.

## The interface

A page `/documents`, a fourth entry of the menu (mobile bar and desktop header), next to the
lists and the budget.

- A sentence at the top says that Gobiloc keeps only the link and that access to the file
  depends on the sharing settings of the storage.
- The links are grouped by category, in the order of the list above; a category without link
  is not shown. An empty state when there is none.
- Each document is a link that opens in a new tab with `rel="noopener noreferrer"`
  (`noreferrer` also keeps the address of Gobiloc out of the storage's logs). The host of the
  link is written under the name, with an "external site" mark, so that the user sees where
  they are going before the click. Then the note and who added it.
- Add and edit use one form in a dialog (name, category, link, note); delete asks for a
  confirmation that says the file itself is not touched. The form refuses a link that does not
  start with `https://` before the API does, with the same message.

## Deliberately out

- No upload, no storage, no copy of the file.
- No preview, no thumbnail, no file type or size: all of them need the server to fetch the
  link.
- No check that the link still works, and no check of who can open it.
- No list of allowed storages: any `https://` address is accepted.
- No roles (owner of a document, read-only flatmates) and no history of changes.
- No limit on the number of links per flat, and no pagination: the list is meant to hold a
  few dozen lines.

## Open questions for the product owner

1. **The categories.** Are these six the right ones (lease and contracts, inventory,
   insurance, bills and invoices, house rules, other)? Should a flat be able to add its own?
2. **Who can change and delete.** Any flatmate today. Should it be the author only, or should
   deletion ask the others?
3. **A flatmate who leaves** keeps the links they copied, and the files stay shared with them
   in the storage: Gobiloc cannot take that back. Is a reminder wanted on the "leave the flat"
   screen ("remember to review who your documents are shared with")?
4. **`http://` links** are refused. Some home devices (a NAS) only have `http`. Keep the
   refusal?
5. **The privacy policy** (`legal.json`) lists what Gobiloc collects at account creation and
   does not mention the content the flatmates add (lists, expenses, now links and notes). A
   link and a note can name people. Should section 1 say so? The legal text is not changed
   here: its meaning is the product owner's to decide.
6. **The name of the menu entry**: "Documents" in both languages. The mobile bar now has four
   entries.
7. **Personal documents** (an ID, a payslip for the landlord) are not what this page is for:
   everything on it is visible to the whole flat. Is a warning wanted in the form?
