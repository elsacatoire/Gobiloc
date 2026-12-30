# What Gobiloc keeps in the browser

Answer to [issue #201](https://github.com/elsacatoire/Gobiloc/issues/201): are cookies the
right tool for the settings and the other things the app stores in the browser, and is there
something better for privacy?

Short answer: the two cookies are the right tool and stay, because the server reads them to
render the pages. The weak point is not a cookie: it is the login tokens in `localStorage`.
This page lists everything that is stored, compares each item with the alternatives, says
what the pull request changes, and proposes issues for the rest.

Code references are to the branch of this pull request (`201-cookies-evaluation`, from `main`
at `ee5ff15`). The legal remarks are a reading of the ePrivacy directive, the GDPR and the
public guidance of the CNIL by a developer, not legal advice.

## Inventory

Everything below was found by searching the code for `cookie`, `localStorage`,
`sessionStorage` and `indexedDB`. There is no IndexedDB, no Cache API, no service worker, no
analytics, and no third-party script. The font is
downloaded when the client is built (`next/font`, `client/app/layout.tsx:1`) and served by the
app itself. The avatars are images of the app.

### Cookies

| Name | Set by | Purpose | Lifetime | Attributes | Read by |
|---|---|---|---|---|---|
| `locale` | The client, in JavaScript (`client/i18n/preferences.ts:67`), when the user changes the language switch (`LanguageSwitch.tsx:36`) or logs in to an account that has a language (`preferences.ts:100`) | The language of the interface: `fr` or `en` | One year (`preferences.ts:17`) | `Path=/`, `SameSite=Lax`, `Secure` on an HTTPS page (new), not `HttpOnly` | The Next.js server, to render every page in the right language (`client/app/layout.tsx:27`) |
| `writing` | The client, the same way (`WritingStyleSwitch.tsx:47`, `preferences.ts:108`) | The writing style: `standard` or `inclusive` | One year | The same | The Next.js server (`client/app/layout.tsx:31`) |
| `theme` (added later, issue #230) | The client (`writeThemeCookie`, `client/utils/theme.ts`), when the user changes the theme switch | The theme: `system`, `light` or `dark` | One year | The same as `locale` | The Next.js server (`client/app/layout.tsx`), so that the first HTML has the right colours. Not kept in the account: a phone and a computer can have a theme each |
| `sessionid`, `csrftoken` | Django, on the API host, under `/admin/` only (`server/gobiloc/urls.py:54`) | The session of a staff member in the Django admin | Django defaults: two weeks, one year | `Secure` outside debug mode (`server/gobiloc/settings.py:37`); `sessionid` is `HttpOnly`; `SameSite=Lax` | Django |

The API itself sets and reads no cookie: it authenticates with the `Authorization` header
(`server/gobiloc/settings.py:168`). A person who uses the app never gets the two admin
cookies.

### `localStorage`

| Key | Written | Content | Lifetime | Read by |
|---|---|---|---|---|
| `authTokens` | At login (`client/context/AuthContext.tsx:151`) and at each token refresh (`saveTokens` in `client/utils/auth/session.ts`) | `{"access": "…", "refresh": "…"}`: the two JWTs. The access token lives 15 minutes, the refresh token 30 days and is replaced at each refresh (`server/gobiloc/settings.py:192`) | Until logout, or until the session is found expired; otherwise it stays, with a refresh token that the server refuses after 30 days | The API client, which sends the access token in `Authorization: Bearer` (`client/utils/api.ts:66`) and the refresh token in the body of `/token/refresh/` (`api.ts:38`) |
| `user` | At login (`AuthContext.tsx:152`) and after the user is read again (`AuthContext.tsx:182`) | The decoded access token: `user_id`, `username`, `avatar`, `flat_id`, and the technical fields of the token (`server/api/views/token_view.py:20`) | The same | `AuthContext` to restore the session after a reload (`AuthContext.tsx:84`); the API client for the flat id of the URLs (`api.ts:25`) |
| `flatmates` (removed) | By the home page, each time it loaded | The id and the username of each flatmate | Until logout | Nothing |

### `sessionStorage`

| Key | Written | Content | Lifetime | Read by |
|---|---|---|---|---|
| `accountPreferencesRead` | After the language and writing style of the account have been read (`client/i18n/preferences.ts:34`) | `1` | The tab; removed when the session ends (`removeStoredSession` in `session.ts`) | `AuthContext`, to read the account once per browser session and not at every page load (`AuthContext.tsx:101`) |

## Evaluation

### Language and writing style: the two cookies

What each place of storage would mean:

| Option | Privacy | Server rendering | Cost |
|---|---|---|---|
| Cookie (today) | Two short values, no identifier, sent to the app's own host with each request, to nobody else | The server reads them: the first HTML is in the right language, with the right `<html lang>` | About 30 bytes per request |
| `localStorage` | Never leaves the browser | The server cannot read it. It would render in the language of the browser, then the client would render again in the chosen one: a flash of the wrong language, a wrong `lang` for a screen reader, and every text rendered twice | Fewer bytes sent, more work in the browser |
| The account only | Nothing in the browser | The server cannot read the account: the tokens are not sent with a page request. And a visitor (login page, information pages) has no account | The same flash |
| `Accept-Language` only, nothing stored | Nothing stored | Works, and it is already the fallback (`client/i18n/config.ts:32`) | A person could not choose a language other than the one of the browser, and there is no browser setting for inclusive writing |

A cookie is the only storage a browser sends with a page request, so it is the only one a
server-rendered page can use. For these two values it is the right tool.

What the cookies cost in privacy is small: they hold `fr`/`en` and `standard`/`inclusive`,
nothing that identifies a person or a browser, and they go to one host. Two points deserve a
line:

- The choice of inclusive writing can be read as a hint of an opinion. It never leaves the
  app's own host, it is the user's explicit choice, and the account already stores it. It is
  one more reason to send the cookie over HTTPS only.
- The cookies stay after logout. This is on purpose (`docs/i18n.md`, "In the account"): the
  person is a visitor again and keeps reading in the language they chose. On a shared
  computer, the next person sees that language and can change it with the switch on the login
  page.

Security: the cookies are not `HttpOnly`, because the browser writes them, and they hold no
secret. A script that could change them would change the language, nothing else; the server
ignores any value that is not in its lists (`config.ts:36`, `config.ts:93`). They give no
right, so they open no CSRF hole. `SameSite=Lax` is the right level: `Strict` would hide the
cookie when a link in an e-mail brings the user to the app, and the first page would be in
the wrong language.

Storage without a choice: already none. A cookie is written when a switch is changed, or
copied from an account in which the user chose; a visitor who touches nothing gets no cookie
and the language of their browser (tests in `client/__test__/RegisterCard.test.tsx` and
`AuthContext.test.tsx`).

Lifetime: one year. The CNIL's guidance uses 13 months as the ceiling for the audience
trackers it exempts from consent and gives no figure for a language cookie; the value is a
choice the user made, so one year is kept. One limit
to know: Safari keeps a cookie written in JavaScript for seven days at most. A visitor on
Safari who does not come back for a week reads in the language of their browser again; a
logged-in user gets the cookie back from the account. Fixing this means letting the server
write the cookie, which is a proposed issue below, not a need today.

### Login tokens: `authTokens` in `localStorage`

This is where a better solution for privacy and security exists.

| Option | Sent with each request | If a script is injected in the page (XSS) | CSRF | Cost |
|---|---|---|---|---|
| `localStorage` (today) | Nothing automatic: the client adds the header to API calls only | The script reads both tokens and takes them away: up to 30 days of access from anywhere, until the refresh token is used again or revoked | None: a browser never sends the header by itself | None |
| Refresh token in an `HttpOnly`, `Secure`, `SameSite` cookie set by the API, limited to the refresh route; access token kept in memory only | The cookie goes to the refresh and logout routes only | The script cannot read the refresh token. It can still call the API while the page is open, but it cannot take the session away | The refresh and logout routes need a protection (`SameSite`, an origin check) | A change on both sides; the API and the client must be on the same site (`gobiloc.example.org` and `api.gobiloc.example.org`) |
| `sessionStorage` | The same as today | The same as today | None | The user logs in again in each tab and after each restart of the browser |

The audit already lists this (C9, `docs/audit/2026-12-security-and-upgrade.md`), and the lifetimes were shortened
since. No injection hole is known: the code has no `dangerouslySetInnerHTML`, and React
escapes what it shows. The move to an `HttpOnly` cookie is still the standard answer and the
one real improvement this evaluation found. It is not in this pull request: it changes the
login, refresh and logout routes, the CORS settings, both API clients, the end-to-end test,
and it depends on where the app is hosted. It is the first proposed issue.

Note the direction: for the tokens, the better solution is a cookie, not the removal of one.
"Cookie" is not the opposite of "private"; what counts is what is stored, who can read it and
where it is sent.

### The stored user: `user` in `localStorage`

It holds what the access token says: ids, username, avatar key. The same data is in the
token next to it, so it adds no exposure, and the client needs it to show the right screen
before the first answer of the API. It is removed with the tokens. Keep; it goes away or
shrinks with the token issue, where the user can be read from the API after the refresh.

### The list of flatmates: `flatmates` in `localStorage`

The home page wrote the id and username of every flatmate at each load, and nothing read
them. It was other people's data, kept in the browser for no purpose, and left behind when
a session expired without a logout. Removed.

### The flag of the account settings: `accountPreferencesRead` in `sessionStorage`

A `1` that saves one `GET /user/` per page load. It holds no data, is never sent and ends
with the tab: `sessionStorage` is the right place. It was removed at logout only, not when
the API client ended an expired session. That was harmless, since a login reads the account
in any case, but a session that ends should leave nothing behind. Fixed.

### Consent and information (not legal advice)

- The rule on consent (article 5(3) of the ePrivacy directive, article 82 of the French data
  protection act) is about any reading or writing on the user's device. It covers
  `localStorage` and `sessionStorage` exactly as it covers cookies: moving a value from a
  cookie to `localStorage` changes nothing to what the law asks.
- Storage that is strictly necessary for a service the user asked for needs no consent. The
  CNIL names, among its examples, the trackers that authenticate a user and those that keep
  a choice of the interface such as the language. Everything Gobiloc stores is of these two
  kinds, and the app has no advertising, audience measurement or third-party storage. On this
  reading, **no consent banner is needed**. Adding analytics or an embedded third-party
  content one day would change that answer.
- No consent does not mean no information: the person must be told what is stored and why.
  The privacy policy said "We use cookies to improve your experience", which named nothing,
  did not mention `localStorage`, and did not say how long anything is kept. It now lists
  each item.

### Energy and bytes

The two cookies add about 30 bytes to each request to the client's host, static files
included. The alternative that removes them costs a second render of every page in the
browser. Removing the `flatmates` key saves a JSON write per load of the home page. None of
these numbers is large; the choice is made on rendering and privacy, not on bytes.

## Decisions

| Item | Decision | Why |
|---|---|---|
| `locale` cookie | Keep; add `Secure` on HTTPS | The server must read it; no better storage for a server-rendered page |
| `writing` cookie | Keep; add `Secure` on HTTPS | The same; the value is a personal choice and should not travel in clear text |
| Lifetime of the two cookies | Keep one year | A choice of the user; under the 13 months the CNIL uses elsewhere |
| Cookies after logout | Keep | Decided with the settings (`docs/i18n.md`); disclosed in the privacy policy |
| `authTokens` in `localStorage` | Change, in its own issue | An `HttpOnly` cookie for the refresh token protects the session from a script; too large and too dependent on hosting for this pull request |
| `user` in `localStorage` | Keep for now | Same data as the token; follows the token issue |
| `flatmates` in `localStorage` | Remove | Written, never read |
| `accountPreferencesRead` in `sessionStorage` | Keep; remove it whenever the session ends | Right storage; one path forgot it |
| Django admin cookies | Keep | Staff only, already `Secure` outside debug mode |
| Consent banner | None | Nothing stored needs consent, on the reading above |
| Privacy policy, section 6 | Rewrite to list what is stored | The information the law asks for, and the text now matches the code |

## What this pull request changes

- **`Secure` on the two cookies** when the page is served over HTTPS
  (`preferenceCookie`, `client/i18n/preferences.ts:60`). Nothing changes on
  `http://localhost`.
- **`flatmates` is no longer written** (`client/app/page.tsx`) nor removed
  (`AuthContext.tsx`, `session.ts`).
- **One function ends the stored session**, `removeStoredSession`
  (`removeStoredSession` in `client/utils/auth/session.ts`): the tokens, the user and the flag of the account
  settings. Logout, an expired stored session, an unreadable one and a refused refresh all
  call it, so none of them leaves a part behind.
- **The privacy policy** (`legal.privacy.sections.cookies`, French and English) lists the
  two cookies, what `localStorage` and `sessionStorage` hold, how long each is kept, that
  there is no advertising, audience or third-party cookie, and what happens when the
  cookies are refused. This changes the meaning of a legal text: the product owner should
  read it before the merge (`.claude/rules/writing.md`, "Legal pages").
- **Tests**: `client/__test__/preferences.test.ts` (the attributes of the cookie),
  `session.test.ts` and `AuthContext.test.tsx` (nothing is left when a session ends),
  `PrivacyPage.test.tsx` (the policy names each cookie the code writes, in every language).
- **Docs**: `docs/architecture.md` and `docs/i18n.md`.

Not changed: the server.

## Proposed issues

### 1. Keep the refresh token out of reach of scripts

**Why.** The two JWTs are in `localStorage` (`client/context/AuthContext.tsx:151`), where
any script that runs in the page can read them. One injection hole, in the app or in a
dependency, would give 30 days of access to an account and to the data of its flat share,
from another machine. The audit lists it as C9.

**What.** The API sets the refresh token in a cookie the page cannot read, and the client
keeps the access token in memory only. Nothing about the session is left in `localStorage`.
A reload gets a new access token from the refresh route.

**Done when**

- [ ] After a login, `localStorage` holds no token, and `document.cookie` does not show the
  refresh token.
- [ ] The refresh cookie is `HttpOnly`, `Secure`, `SameSite=Lax` or `Strict`, limited to the
  token routes, and lasts as long as the refresh token.
- [ ] A reload keeps the user logged in; a logout removes the cookie and revokes the token.
- [ ] A request to the refresh or logout route from another site is refused (test).
- [ ] The privacy policy and `docs/design/browser-storage.md` describe the new storage.
- [ ] `make check` and `make e2e` pass.

**Notes.** A product and hosting decision first: the cookie needs the client and the API on
the same site (two subdomains of one domain), which the deployment issue #111 has not fixed
yet. `CORS_ALLOW_CREDENTIALS` (`server/gobiloc/settings.py:163`) and `withCredentials` on
the refresh call become necessary. Files: `server/api/views/token_view.py`,
`client/context/AuthContext.tsx`, `client/utils/api.ts`, `client/utils/auth/session.ts`,
`e2e/`. The stored `user` can go at the same time: read it from `GET /user/` after the
refresh.

### 2. Stop allowing credentials in CORS while the API uses none

**Why.** `CORS_ALLOW_CREDENTIALS = True` (`server/gobiloc/settings.py:163`) tells browsers
that the client's origin may send cookies to the API. The API reads no cookie, so the
setting gives nothing today: it is a permission nobody uses, on the host that also serves
the Django admin and its session cookie.

**What.** The API no longer answers `Access-Control-Allow-Credentials: true`.

**Done when**

- [ ] A cross-origin answer of the API has no `Access-Control-Allow-Credentials` header
  (test).
- [ ] The app still logs in, refreshes and logs out (`make e2e`).

**Notes.** One line, with a server test. Not done here because the server tests could not be
run on this branch. If issue 1 is done first, the setting stays and this issue is closed.

### 3. Keep the language choice of a Safari visitor for more than seven days

**Why.** Safari keeps a cookie written in JavaScript for seven days at most. A visitor who
chose English on the login page and comes back ten days later reads French again. A logged-in
user is not affected for long: the account gives the cookie back at the next session.

**What.** The server writes the `locale` and `writing` cookies, so the browser keeps them
for their full lifetime.

**Done when**

- [ ] Changing a switch sets the cookie from a server answer (`Set-Cookie`), with the same
  attributes as today.
- [ ] The cookie is still not written before the user makes a choice.
- [ ] The switches still work for a visitor and for a logged-in user (tests).

**Notes.** A Next.js server action or a route handler can write it. Low priority: check with
real use on Safari first. The seven-day limit is Safari's documented behaviour; it was not
measured on Gobiloc.
