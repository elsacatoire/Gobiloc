# Evaluation: Gobiloc as an installable web app (PWA)

Answer to [issue #249](https://github.com/elsacatoire/Gobiloc/issues/249): would the project
benefit from being a PWA, to be easy to use on any device? If so, track it; if something else
is better, say what.

**Short answer: yes, in its simplest form.** An icon on the home screen and a window without
the browser's bars, on phones and computers, for the price of one small file and a few icons.
No alternative gives more for the effort today. Offline use and notifications are separate
subjects: they cost much more, and neither is needed to install the app.

Code references are to `main` at `fcc926e`. The web pages were read on 2026-12-28.

## What "PWA" covers

Three independent things go under this name:

| Part | What the user gets | What it takes | Now? |
|---|---|---|---|
| **Installable** | An icon, a window of its own, a place among the other apps | A manifest (one file) and icons | **Yes** |
| **Offline** | Pages that open without a network | A service worker, a copy of the flat's data on the device, a rule for changes made offline by two people | No |
| **Notifications** | "Bob added an expense" | A service worker, subscriptions stored by the API, a job that sends, a setting per person | Later, if asked |

## Where the app stands

Measured with Chromium on a production build, by asking the browser what prevents the
installation:

| Build | Answer of the browser |
|---|---|
| `main` today | One error: `no-manifest` |
| The same, with a 10-line manifest and two icons (a trial, not kept) | No error |

So the manifest is the only thing missing for Chromium, and no service worker is needed. The
rest is already there: the pages adapt to a phone, with a bottom menu, and the production
images are made to run behind HTTPS, which installation requires outside `localhost`.

## What each device does

| Device | Today | With a manifest and icons |
|---|---|---|
| iPhone, iPad (iOS 26 and later) | "Add to Home Screen" already opens any site as an app [1] | The same, with our name and icon |
| iPhone, iPad (older) | A bookmark that opens the browser [1] | An app, from the Share menu |
| Android, Chrome or Samsung Internet | A shortcut | A real installed app, from the menu of the browser [2][3] |
| Android, other browsers | A shortcut | A shortcut with our icon [3] |
| Computer, Chrome or Edge | A shortcut | An app in its own window [3] |
| Mac, Safari 17 and later | "Add to Dock" works for any site [3] | The same, with our name and icon |
| Firefox on a computer | Its own web apps, on Windows only [4] | No change: Firefox does not read the manifest to install [3] |

One more gain on iPhone: Safari deletes what a site stored by script after 7 days without a
visit. That includes our login tokens (`localStorage`) and the language cookies, so a person
who opens Gobiloc every other week may have to log in each time. An app on the home screen is
exempt [5].

## What changes once there is no browser around the page

Found by reading the code; to be handled with the manifest, or the installed app is worse than
the site:

1. **No reload button.** Pages load their data once, and nothing reads it again when the user
   comes back to the app. In a browser one reloads; in an installed app a list shared with
   flatmates would stay old. Data must be read again when the app comes back to the front.
2. **The edges of the screen.** Nothing in the client handles the rounded corners and the home
   bar of recent phones (`safe-area-inset`): the bottom menu may sit under the bar.
3. **The icon.** The largest "G" in the repository is 277 × 327 pixels, and an icon needs
   512 × 512. Android also cuts icons in a circle, so it needs a margin around the drawing.
4. **Invitation links** (`/join#<code>`) may open in the browser rather than in the installed
   app, above all on iPhone, where the two do not share the session. Joining still works after
   a login, but it has to be tried on real phones.

Two points depend on the hosting ([#111](https://github.com/elsacatoire/Gobiloc/issues/111)):

- **The address must be final before people install.** An installed app belongs to its address:
  moving from `….onrender.com` to our own domain means installing and logging in again.
- **On a free Render plan the client sleeps too.** After 15 minutes without a visit, opening the
  icon would wait about a minute, before our own "waking up" message (#245) can show, since
  that message is part of the client. People forgive this less from an app than from a site. If
  it hurts, the smallest answer is a service worker that holds one page, the waiting one.

## Alternatives

| Option | For | Against |
|---|---|---|
| **Stay a plain site** | Nothing to do | On an older iPhone and on Android it remains a bookmark; no icon of ours |
| **Installable web app** (proposed) | One code base, no store, no fee, updates at once, removable at any time | Nobody finds it in a store; installing on iPhone goes through the Share menu, which has to be explained |
| **The site wrapped for the stores** (Capacitor, or a Trusted Web Activity on Android) | Present in the stores | US$99 a year for Apple [6], US$25 once for Google [7]; a personal Google account must first run a test with 12 people for 14 days [8]; Apple can refuse an app that is only a repackaged site [9]; reviews, signatures, releases |
| **A native app** (React Native, Flutter, Swift and Kotlin) | The best integration | A second client to write and maintain |

Nothing is lost by starting with the installable app: the Android wrapper needs the manifest
anyway, and the API would serve a native app as it is.

## Privacy and energy

- The manifest stores nothing on the device and sends nothing to anyone: no consent to ask, no
  change to the privacy policy.
- Offline use would change that: the lists, expenses and names of the flat would be copied on
  each device, and would have to be erased at logout. It is one more reason to leave it out.
- Notifications pass through the servers of Apple, Google or Mozilla. That would have to be
  written in the privacy policy, and be off until the person turns it on.
- A few icons weigh far less than a store app, and no second program has to be built and
  distributed.

## Proposal

One issue, [#256](https://github.com/elsacatoire/Gobiloc/issues/256): **"Gobiloc can be installed on a
phone or a computer"**. Done when:

- [ ] the app has a manifest with its name, colours and icons (192, 512, one with a margin for
      Android, one for iPhone), and Chromium reports no installability error;
- [ ] an installed app shows fresh data when it comes back to the front;
- [ ] on a recent phone, nothing sits under the notch or the home bar;
- [ ] a short text says how to install it on iPhone, Android and a computer, in French and
      English, and is not shown inside the installed app;
- [ ] it was tried on a real iPhone and a real Android phone, an invitation link included.

The first four can be built now. The last needs the app online, over HTTPS. Not in this issue:
offline use, notifications, stores.

## Questions for the product owner

1. Is there a larger version of the "G" (1024 × 1024 or more, or the original)? Otherwise a
   simpler icon has to be drawn.
2. Which address will the app keep? People should install it from there.
3. Would notifications be used, and for what? They would get their own issue.

## Not checked

No real phone was used: the table of devices comes from the documentation of the browsers.
Whether Chrome also offers the installation by itself, without a service worker, is not clear:
its two pages [2] disagree.
Only Chromium was asked about the installation. The Apple rule on repackaged sites was read in
summary.

## Sources

1. WebKit, [Features in Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)
2. Chrome, [What does it take to be installable?](https://web.dev/articles/install-criteria) and
   [the end of the service worker requirement](https://developer.chrome.com/blog/update-install-criteria)
3. MDN, [Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)
4. Mozilla, [Web apps in Firefox for Windows](https://support.mozilla.org/kb/web-apps-firefox-windows)
5. WebKit, [Tracking prevention](https://webkit.org/tracking-prevention/)
6. Apple, [Developer Program](https://developer.apple.com/programs/)
7. Google, [Play Console registration](https://support.google.com/googleplay/android-developer/answer/6112435)
8. Google, [Testing requirements for personal accounts](https://support.google.com/googleplay/android-developer/answer/14151465)
9. Apple, [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/), 4.2
