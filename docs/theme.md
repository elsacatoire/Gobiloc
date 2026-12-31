# Theme: the colour tokens

The colours of the app have names. The values are in `client/app/globals.css` (the `:root`
block for the light theme, `.dark` for the dark one), `client/tailwind.config.ts` maps each one to a Tailwind colour, and the code uses the
name: `bg-primary`, `text-destructive`, `border-input`. To change a colour of the brand, change
its value in `globals.css`, nowhere else.

## The tokens

A token named `x` gives the classes `bg-x`, `text-x`, `border-x`, and so on. `x-foreground` is
the colour of text and icons on a `bg-x` background.

| Token | Light value | Use it for |
|---|---|---|
| `background` / `foreground` | white / near-black | The page and its text |
| `card` / `card-foreground` | white / near-black | The surface of a card |
| `popover` / `popover-foreground` | white / the foreground colour | Popovers |
| `primary` / `primary-foreground` | `teal-700` / near-white | The main action of a screen, links, a checked box |
| `primary-hover` | `teal-800` | The background of a `primary` element under the pointer |
| `secondary` / `secondary-foreground` | light teal / navy | An action that matters less than the main one (`secondary` button) |
| `brand` / `brand-foreground` | `amber-400` / `gray-800` | The identity of Gobiloc: the header, the open page in a dark menu |
| `brand-soft` | `amber-200` | The light side of the header, a badge that must be seen; its text is `brand-foreground` |
| `brand-ring` | `teal-700` | The ring around the avatar of the header, when the profile is open |
| `cta` / `cta-foreground` | `orange-700` / near-white | The one call to action that must stand out from the main buttons ("Register") |
| `cta-hover` | `orange-800` | The background of a `cta` element under the pointer |
| `inverse` / `inverse-foreground` | `gray-800` / white | A dark bar on a light page: the bottom menu, the footer |
| `destructive` / `destructive-foreground` | `red-700` / near-white | An error message, a text or an icon that warns about a loss |
| `destructive-gradient-from`, `destructive-gradient-to` | `slate-900`, `slate-950` | The background of the `destructive` button only (see below) |
| `success` | `teal-700` | The message that says something worked |
| `info` | `blue-700` | A neutral status message ("Joining…") |
| `hint` | `slate-600` | A second text: the line that helps to fill a field, a date, "nothing here yet" |
| `muted` / `muted-foreground` | pale slate / grey | A quiet surface; the example in an empty field, which must not look like a value |
| `accent` / `accent-foreground` | pale cyan / navy | The surface under the pointer or the focus: `outline` and `ghost` buttons, an item of a list |
| `border` | pale slate | Lines that separate: cards, tables |
| `input` | `slate-500` | The edge of a field, of a select, of an `outline` button (4.76:1 on white; an edge needs 3:1) |
| `ring` | teal | The focus ring |

## Rules

- Write a value as the three HSL channels separated by spaces (`175.3 77.4% 26.1%`), with the
  name of the palette colour in a comment. Commas break the opacity classes (`bg-secondary/80`).
- A text and its background are at 4.5:1 or more, at rest and under the pointer. For the
  buttons and the messages, `client/__test__/theme.test.ts` computes it from `globals.css`, in both
  themes: a new value that breaks a pair fails the test.
- No palette class (`bg-teal-700`), no colour written by hand (`text-[#0f766e]`): see "The check".
- An icon takes its colour from a class (`<Pencil className="text-primary" />`), never from the `color`
  prop. In a button it needs none: it has the colour of the text.
- A paler surface is a token with an opacity (`bg-secondary/20`), not a new colour.
- A new token is added in four places: its value in `:root`, its value in `.dark`, its line in
  `tailwind.config.ts`, its row in the table above.

## The check

`npm --prefix client run colours:check` (part of `run check` and of the CI) fails on a palette class, on a
colour written by hand, on a `color` prop and on a `dark:` class in `client/app/`, with the file and the line. It leaves out
`components/ui/`, written by the shadcn CLI: its two dialogs darken the page with `bg-black/80`.
Two colours stay outside the tokens because no CSS reads them: `themeColor` in `layout.tsx` and the ones
of `manifest.ts`, which the browser and the phone take as they are. Change them with `brand`.

## The buttons

| Variant | Colours | For |
|---|---|---|
| `default` | `primary`, `primary-hover` under the pointer | The main action |
| `cta` | `cta`, `cta-hover` under the pointer | "Register" on the welcome page |
| `secondary` | `secondary` | A second action next to the main one |
| `outline` | `input` edge, `accent` under the pointer | A neutral action (clear a form) |
| `ghost` | `accent` under the pointer | An icon button |
| `link` | `primary` text | A link with the size of a button |
| `destructive` | dark gradient, near-white text | Delete, leave, log out |

## Decision: the `destructive` button stays dark

The `destructive` button does not use the `destructive` colour (red). It keeps the dark
gradient it had before the tokens (`slate-900` to `slate-950`), now named
`destructive-gradient-from` and `destructive-gradient-to`. The move to tokens was meant to
change no colour except the ones that failed contrast, and a red button for "Delete", "Leave"
and "Log out" is a change of design: it waits for a decision of the product owner. To make the
button red then, replace its classes in `button.tsx` with
`bg-destructive text-destructive-foreground` (6.18:1) and remove the two gradient tokens.

Its hover class (`hover:bg-destructive/90`) was removed: the gradient covered it, so it never
showed. The button has no hover state, as before.

## Dark theme

The user chooses **Automatique**, **Clair** or **Sombre** (`ThemeSwitch`, next to the language).
Automatique, the default, follows the device.

- **The choice** is in the cookie `theme` (`client/utils/theme.ts`). The server reads it and writes
  the class of `<html>`: `light`, `dark`, or none for "Automatique" (`client/app/layout.tsx`).
- **Without a class**, a media query of `globals.css` applies the same `.dark` block when the device
  is dark. No script is needed, so the page never shows in the wrong colours first.
- **`color-scheme`** is set with the tokens: the browser draws the scrollbars, the lists of a select
  and the calendar of a date in the right theme.
- **The header stays yellow, but less bright**: `amber-400` to `amber-500`, one or two shades below the
  light theme. The badges and the open page of the menu follow, since they use `brand` too.
- **No `dark:` class.** By default it only follows the device, not the choice of the user. A colour
  that must change is a token with two values.
- `light` and `dark` are in the `safelist` of `tailwind.config.ts`: they are not written in `app/`,
  and Tailwind would leave the `.dark` block out of the built CSS.

Values: the page is darker than its cards, since a shadow does not show on it. A colour used for a
text (`primary`, `destructive`, `success`, `info`) goes from the 700 shade to the 400 one.

Limits: the bar of the phone (`themeColor`) and the start screen of the installed app
(`manifest.ts`) keep one colour.
