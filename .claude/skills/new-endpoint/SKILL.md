---
name: new-endpoint
description: "Add a full API route to Gobiloc: model, migration, serializer, view with the flat membership check on reads and writes, URL registration, tests including the member-of-another-flat case for each method, error codes, entry in docs/api.md, client type and service, texts in both languages, then make check. Use when someone asks for a new endpoint, route, resource or API feature, or runs /new-endpoint."
argument-hint: "<resource and what it does>"
---

# New endpoint: from the model to the client service

Read `.claude/rules/backend.md` and `.claude/rules/frontend.md` first. Work on a branch.

1. **Agree on the shape.** Before writing code, state the route (`/api/v1/flat/<flat_pk>/…`),
   the methods, the fields, and who may call it. Ask when one of these is unclear.

2. **Model.** `server/api/models/<name>_model.py`, re-exported in `api/models/__init__.py`. It
   reaches its flat through a foreign key (directly, or through its parent). Import other
   models from their sibling module, not from the package.

3. **Migration.** Generate it, do not write it by hand, then check:

   ```bash
   cd server && .venv/bin/python manage.py makemigrations
   make -C server migrations-check
   ```

4. **Serializer.** `server/api/serializers/<name>_serializer.py`, with explicit `fields`. The
   fields that say who owns the object (flat, parent, author) are read-only: they come from
   the URL and from `request.user`.

5. **View.** `server/api/views/<name>_view.py`, a viewset with only the actions the route has.
   The membership check runs for **every** method:
   - `permission_classes = [IsAuthenticated, IsFlatMember]` (`server/api/permissions.py`):
     the flat of the URL is `request.user.flat_share`;
   - each parent of the URL (`todo_pk`, `budget_pk`) belongs to that flat: load it with the
     flat as a filter, as `TaskViewSet.get_todo` does (404 otherwise);
   - `get_queryset` is not called on `create`: never rely on it for the check. In
     `perform_create`, save the flat or the parent from the URL.

6. **URL.** Register the viewset in `server/gobiloc/urls.py` on `flat_router`, the nested router
   of `flat` (or on `task_router` / `expense_router`, or a new one nested under `flat_router`,
   to be included in `urlpatterns`), with a `basename`.

7. **Errors.** Refuse a request by raising a DRF exception with a code of `ErrorCode`
   (`server/api/errors.py`); reuse a code when one says the same thing. For a new one:
   - add it to `ErrorCode`, then run `make -C server error-codes`, which writes
     `server/api/error_codes.json`;
   - add it to the tables of `docs/api.md` ("Errors");
   - in the client, add its entry to `apiErrorKeys` (`client/api/apiError.ts`), and its text to
     `errors.json` in each language if no existing text fits (step 12).

   A test on each side fails when one of these is missing.

8. **Tests.** `server/api/tests/<subject>/test_<name>_view.py` (each folder has an
   `__init__.py`; the subject is the resource, not the layer), with `APITestCase`,
   `reverse("<basename>-list" | "<basename>-detail")` and two flats with one user each, built
   with the factories of `server/api/tests/helpers.py` and logged in with
   `force_authenticate`. For each method the route has:
   - the member succeeds;
   - the member of another flat gets 403 or 404, and nothing is written (count the rows);
   - an anonymous request gets 401.

   Add the cases the body allows: an id of another flat's object in the body is refused.

9. **Probe.** `make -C server probe`: the new route must appear, with no `OPEN` line. A route
   listed as "Not probed" has a URL parameter or a model the probe does not know: add it to
   `server/api/management/commands/access_probe.py`.

10. **Docs.** Add the route to `docs/api.md`: method, path, body, answer, errors.

11. **Client type and service.**
    - `client/types/<Resource>Type.ts`: a type with what the serializer sends, and a `…DTO` type
      with what it accepts. Its builder goes in `client/__test__/fixtures/`.
    - `client/api/services/<resource>Service.ts`: one function per call, through `apiFlatClient`
      (routes of the flat) or `apiClient`, sent with
      `request(call, "<fallbackKey>")` (`client/api/request.ts`). It throws an `AppError` that
      carries the key of a message: no text, no `try / catch`, no URL with a host in it.
      `documentService.ts` is a short example.
    - When a page reads it: a query in `client/api/queries.ts`.

12. **Texts.** The message of each fallback key, and every other new text, in
    `client/i18n/messages/<locale>/`, in French and in English, following
    `.claude/rules/writing.md`. `npm --prefix client run i18n:check` compares the languages.

13. **Check.** `make check`. Fix what fails, then sum up: the route, the files, what the tests
    cover.
