# Roadmap

What could be built next, and what each idea is worth, costs and needs. Asked for by the product
owner in [#306](https://github.com/elsacatoire/Gobiloc/issues/306), to choose what to work on. It
also answers the second half of [#253](https://github.com/elsacatoire/Gobiloc/issues/253): what new
calls to the API would bring.

- What works today is in the [README](../README.md#what-works-what-is-planned).
- What was decided, or put off, is in [decisions.md](decisions.md).
- A feature gets an issue once it is chosen, not before.

**Short answer.** Before going online: finish the shares of the expenses, and add a "forgotten
password", which is missing. Then the contacts, the chores in turn and the agenda: useful every week,
and free to run. The app for landlords is a second product: possible, but start with
[a small step](design/landlord-app.md).

Read at `main@33bc4c7`. Prices and web pages read on 2026-12-31.

## How to read the table

| Column | Meaning |
|---|---|
| **Size** | Compared with what we have built, not in days. **S**: like editing the flat and a task ([#264](https://github.com/elsacatoire/Gobiloc/pull/264), 600 lines). **M**: a table, its routes and a page, like the documents ([#210](https://github.com/elsacatoire/Gobiloc/pull/210)) or the repayments ([#300](https://github.com/elsacatoire/Gobiloc/pull/300)), 1,400 to 1,900 lines. **L**: several M |
| **API** | What the server must learn: nothing, a field, new routes |
| **Cost** | Per month, for the few flats of a start, on top of the hosting |
| **Needs** | What must exist first. The [shared parts](#the-shared-parts) are below |

Sizes are my estimates. The value is a judgment too: nobody uses the app yet, so no figure backs it.

## The candidates

### Now: before going online

| Feature | Why | Size | API | Cost | Needs |
|---|---|---|---|---|---|
| **An expense says who shares it**, then the balance of someone who left, then the warning before leaving | Decided ([study](design/leaving-a-flat.md)). Hard to add once there is real data | M, S, S | A table | 0 | |
| **Forgotten password** | Someone who forgets it loses the account today | S | 2 routes | 0 | E-mails |

### Next: used every week, free to run

| Feature | Why | Size | API | Cost | Needs |
|---|---|---|---|---|---|
| **Contacts**: the useful numbers of the flat (landlord, caretaker, plumber), and the phone of a flatmate who wants to share it | Everybody looks for them on a bad day. The closest to the documents page, so the safest to build | M | New routes, and a field that already exists | 0 | |
| **Chores in turn**: a task has a person and a day, and comes back every week | The first subject of argument in a flat | M | Fields on the tasks | 0 | Reminders can wait |
| **Agenda 1**: the events of the flat, and who is away | One place for the visit of the plumber and the party. The absences are already in the profiles | M | New routes | 0 | |
| **Agenda 2**: see it in Google, Apple or Outlook | People will not open a second calendar | S | 1 route | 0 | Agenda 1, the app online |
| **From the shopping list to the expense**: the list is done, "Add the expense" opens the form already filled in | Two features that exist and do not know each other | S | Nothing | 0 | |
| **An expense that comes back**: rent, internet, electricity | Typed again every month today | S | A table | 0 | Shares of the expenses |

### Later: when people ask

| Feature | Why wait | Size | API | Cost | Needs |
|---|---|---|---|---|---|
| Notifications | On an iPhone they only work once the app is installed. Which ones are worth it is still [open](decisions.md) | M | New routes | 0 to 1 $ | The app online, a clock |
| Categories of expenses, and where the money goes | Pleasant, not needed to settle | S | A field | 0 | |
| Download the expenses (a file for a spreadsheet) | For a flat that closes | S | Nothing | 0 | |
| A board: short notes for the whole flat | The small version of the messages, see below | S to M | New routes | 0 | |
| App for landlords | A second product, with other users and other rules: [study](design/landlord-app.md) | L | A second access rule | To be seen | Flats that use the app |

### I advise against

| Idea | Why | Instead |
|---|---|---|
| **Messages** (a chat) | Most flats already have a group elsewhere. A chat worth leaving it for needs instant delivery, notifications, pictures and a way to report abuse: L, for less than what people have | The board above |
| **Shared passwords and access codes**, announced on our presentation page | Storing them means being able to read them back, unless each phone encrypts them for the others, which is hard to get right. OWASP asks to [hash passwords](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), and keeps encryption for rare cases. One leak would open the Wi-Fi, the streaming accounts and the front door | A password manager: Bitwarden shares with [one other person for free](https://bitwarden.com/pricing/), and with six for about 4 $ a month. And take the promise off the page |
| **Uploading files** | Decided with the [documents](design/flat-documents.md): links only. Render's free plan [keeps no file](https://render.com/docs/free) | The links |
| **Two-way sync** with Google Calendar | A sign-in with Google, keys to keep, and conflicts to settle, for each brand | Agenda 2: read only, one standard for all |

## The shared parts

Four parts are not features, but features wait for them. The first one that needs a part pays for it,
the next ones have it for free.

| Part | Who needs it | How | Cost | To know |
|---|---|---|---|---|
| **Sending an e-mail** | Forgotten password, reminders | A service, called over HTTPS | 0: [Resend](https://resend.com/pricing) gives 3,000 a month, 100 a day | Render's free plan [blocks the usual e-mail ports](https://render.com/docs/free) (25, 465, 587), so Django's default way does not work there. Plan for a domain name of our own |
| **A clock**: doing something when nobody is there | Reminders, notifications | A scheduled job | [1 $ a month at least](https://render.com/docs/cronjobs) on Render, or 0 with GitHub Actions | GitHub's can be [late or skipped, and stops after 60 days](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) without activity on the repository. It wakes the app each time |
| **Notifications** | Reminders, "Bob added an expense" | A service worker and the standard [Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API) | 0 | On an iPhone, only for an app [added to the home screen](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), after a tap on a button |
| **A calendar address** | Agenda 2 | A secret address per person, in [iCalendar](https://www.rfc-editor.org/rfc/rfc5545), the standard format | 0 | Whoever has the address reads the agenda: it must be possible to change it. Not tried: whether calendars wait for an API that takes a minute to wake up |

Many things need no clock: what comes back can be worked out **when someone opens the page**. That is
how an absence ends today.

**What the app costs to run**: 0 on the free plans, asleep after 15 minutes without a visit. Awake all
the time, [7 $ a month](https://render.com/pricing) for each of the two services. No feature of "Now"
or "Next" changes that.

## Notes on the first ones

**Forgotten password.** Today a maintainer has to set a new one by hand in `/admin/`, where a typed
password was saved readable until [#307](https://github.com/elsacatoire/Gobiloc/pull/307). Django ships the part that is easy to get wrong, the
[single-use link](https://docs.djangoproject.com/en/5.2/topics/auth/default/). OWASP
[adds](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html): the same answer
whether the account exists or not, a limit per account, a link that expires.

**Contacts.** Two different things. *The numbers of the flat* are a new table, like the documents: a
name, a role, a phone, a note; a [`tel:` link](https://www.rfc-editor.org/rfc/rfc3966) calls from the
phone. *The phone of a flatmate* already has its field (`User.phone`), which nothing reads or fills: it
goes in the profile, hidden unless the person shows it, like the gender. The privacy policy must say
that both are kept, as the plumber has no account and did not ask to be there.

**Agenda.** Start with single events: a title, a day, an hour if needed, a note. Events that repeat
have many special cases ("every month, except in August") and come later, if asked.

The agenda and the messages have an empty page each (`/agenda`, `/messages`), out of the menus since
[#108](https://github.com/elsacatoire/Gobiloc/issues/108). To bring one back once it is built, add it to
`client/app/components/layout/menuItems.ts`.

## Questions for the product owner

1. **The order.** Forgotten password, then contacts, then chores or agenda: is it yours?
2. **Contacts**: both kinds, or the numbers of the flat first? I advise the numbers first.
3. **Agenda**: what would you put in it, in your own flat? The answer decides the first version.
4. **Messages ("Bulles")**: is a board of short notes enough? I advise yes.
5. **Shared passwords**: may we take the promise off the presentation page? I advise yes.
6. **Landlords**: see the [questions of the study](design/landlord-app.md#questions-for-the-product-owner).

## Keeping this page

- A new idea is one line in "Later", with its size and its cost, even rough.
- **Now, next, later**, and no dates: a common way to order work
  [by how sure we are](https://www.prodpad.com/glossary/now-next-later-roadmap/), for a team that cannot
  promise a day.
- When a feature is chosen, it gets an issue and its line links to it. When it is built, its line goes to the README.
- When an idea is refused, the answer goes to [decisions.md](decisions.md), with the reason.
