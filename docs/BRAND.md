# Brand

Sent by the owner on 2026-10-29.

## Mock-up

The landing page design: [`docs/design/flux-landing-mockup.html`](design/flux-landing-mockup.html).
Open it in a browser (double-click it in Finder, or drag it into Chrome). On
GitHub, click **Download raw file**, then open the download. The values on this
page come from it.

## Colors

| Role         | Hex       |
| ------------ | --------- |
| Main color 1 | `#000000` |
| Main color 2 | `#C6BDB3` |
| Accent       | `#E0B697` |
| Accent       | `#D8BFAD` |
| Accent       | `#8D838C` |
| Accent       | `#53444F` |
| Accent       | `#999F94` |
| Accent       | `#58676A` |

The site uses only black, white, and sand (`#C6BDB3`), decided 2026-11-02.
The accent colors are left out on purpose. The Tailwind classes for the three
site colors are in `CONTRIBUTING.md` (Brand section).

**Sand section backgrounds** are kept for the Footer, with one exception on
purpose (added 2026-12-30, FLU-130): the **Feral Flow strip** on the Wellness
page (`FeralFlowStrip.tsx`), a full-width `bg-brand-sand` band with Feral
Flow's black logo and her quote in large italics, centred. It's the one place
her own brand shows; the rest of the Wellness page is Flux black and white.
Sand also appears in smaller places (divider lines, tags, `Button`'s hover).

## Fonts

Decided 2026-11-11, from the mock-up. Both are free on Google Fonts and loaded
with `next/font/google` in `src/app/[locale]/layout.tsx`.

| Font                   | Use                   | Tailwind class |
| ---------------------- | --------------------- | -------------- |
| **DM Serif Display**   | Headings              | `font-heading` |
| **Cormorant Garamond** | Body text and buttons | `font-body`    |

The fonts in the brand sheet (Momcake and others) are not used: their web
licenses are unclear, and this repo is public.

## Heading sizes

Phone → desktop (desktop starts at 768px wide, Tailwind's `md:`).

| Level | Phone | Desktop | Classes                               |
| ----- | ----- | ------- | ------------------------------------- |
| h1    | 48px  | 72px    | `text-heading-1 md:text-heading-1-lg` |
| Hero  | 48px  | 96px    | `<Heading level={1} size="hero">`     |
| h2    | 40px  | 64px    | `text-heading-2 md:text-heading-2-lg` |
| h3    | 24px  | 32px    | `text-heading-3 md:text-heading-3-lg` |
| Small | 24px  | 32px    | `<Heading size="small">`              |

`size="hero"` isn't used since FLU-141. The homepage hero uses the same sizes
on plain text instead: the motto on the video (`text-heading-1
md:text-heading-hero-lg`, a `<p>`), and the hook line under it (`text-heading-2
md:text-heading-1-lg lg:text-heading-hero-lg`, a `<p>`, two lines at most). The
page's h1 there is `size="small"`, a subheading under the hook.

`size="small"` keeps the level's tag (h2 by default) at the h3 size: the
subheadings on text pages like Privacy, so they don't compete with the h1.

Line spacing is 1.05 for all levels (decided 2026-11-12), except the Hero on
desktop (0.95); the same classes set it.

Use the `Heading` component instead of adding these classes by hand.

## Body text

From the mock-up (decided 2026-11-12): 20px on phones, 22px on desktop, line
spacing 1.45, weight 500 (medium). It's already the default on every page
(`text-body md:text-body-lg font-medium` on `<body>`), so paragraphs don't need
a class. Cormorant Garamond loads only 500 and 700 (bold).

## Labels

The small all-caps text above headings and on footer and contact columns
("THE STUDIO", "HOURS"). From the mock-up (decided 2026-11-12): bold, all caps,
14px on phones, 15px on desktop, letter spacing 0.2em.

`text-label md:text-label-lg tracking-label font-bold uppercase`

## Layout

From the mock-up (decided 2026-11-12). The `Section` component uses these.

| What                          | Phone  | Desktop | Classes                       |
| ----------------------------- | ------ | ------- | ----------------------------- |
| Section spacing (top, bottom) | 72px   | 144px   | `py-section md:py-section-lg` |
| Side padding                  | 20px   | 40px    | `px-gutter md:px-gutter-lg`   |
| Content width (max)           | 1200px | 1200px  | `max-w-content mx-auto`       |

## Buttons

From the mock-up (decided 2026-11-11; details added 2026-11-12; dark-background
rules added 2026-11-28):

- Pill shape (`rounded-full`), at least 48px tall (`min-h-12`), 24px side
  padding (`px-6`)
- **Primary (default, on light/sand backgrounds):** black fill, white text,
  black keyboard focus ring (`focus-visible:outline-brand-black`).
  **Hover** (decided 2026-12-22, FLU-108): a brand-sand to brand-white layer
  (`bg-linear-to-br from-brand-sand to-brand-white`) sweeps in diagonally
  from the bottom left corner over 300ms (ease-out), the text and icon turn
  black (`hover:text-brand-black`), and a thin black ring
  (`hover:ring-1 hover:ring-brand-black`) keeps the edge visible on white.
  It's the button's `::before`, clipped to the pill by `overflow-hidden`.
  With reduced motion it appears at once instead of sliding. Built into
  `Button`, so every black button has it (Join Flux on the white nav bar,
  the WhatsApp buttons, Schedule, Send, and the black chat circle).
- **Primary on dark backgrounds / photos (`tone="light"`; today only the
  white chat pill):** soft off-white fill (white at 90%, `bg-brand-white/90`,
  like the BLOK site), black text (`text-brand-black`), white keyboard focus
  ring (`focus-visible:outline-brand-white`, overriding the site-wide
  `currentColor` ring so it stays visible on dark backgrounds).
  **Hover** (decided 2026-12-22, FLU-108): the same diagonal sweep as the
  black button, in reverse colours, so both chat launcher shapes share one
  hover. A brand-sand to brand-black layer
  (`bg-linear-to-br from-brand-sand to-brand-black to-80%`) sweeps in from
  the bottom left corner over 300ms (ease-out), the text and icon turn white
  (`hover:text-brand-white`), and a thin white ring
  (`hover:ring-1 hover:ring-brand-white`) keeps the edge visible on dark
  photos. The black arrives at 80% of the way (`to-80%`) rather than at the
  far corner, so the white text stays readable where it crosses the sand
  corner: at least 5.3:1 (4.2:1 without it, under the 4.5:1 that 15px text
  needs); the icon at least 3.4:1. Same `::before`, clipping and
  reduced-motion rules. It replaced the plain sand hover
  (`hover:bg-brand-sand`).
- **Large (`size="large"`, Book a class and See prices in the Hero):** on desktop, 64px tall with 28px side padding
  and 19px text. Same as normal on phones.
- **Secondary:** 2px black outline (`border-2`), black text; sand background on
  hover
- **Secondary on dark backgrounds / photos** (decided 2026-12-21, FLU-110): 2px
  white outline, white text, no fill; sand background with black text on hover,
  white keyboard focus ring
- **Small (`size="small"`, nav bar):** 44px tall (`min-h-11`) with 20px side
  padding (`px-5`). Used for Join Flux: white outline over the Hero (so it
  doesn't look like the white chat pill), then solid black with white text on
  the white nav bar, like the chat circle (a thin black outline looked weak
  there, 2026-12-21).
- Cormorant Garamond bold, 15px, all caps, letter spacing 0.16em
  (`tracking-button`)
- Pointer (hand) cursor on every button (`cursor-pointer`, added 2026-12-22,
  FLU-108). Tailwind v4 gives a `<button>` the plain arrow by default, so
  `Button` asks for it.
- Every button is a hover group (`group`, added 2026-12-22, FLU-108), so what's
  inside it can change while the button itself is hovered (`group-hover:`).
  Used by the chat launcher: on hover, its chat bubble turns into Fluxbot's
  robot icon (a TV-headed robot, drawn in `currentColor` only), and the pill's
  label reads "Ask me anything" / "Pregúntame algo" (`chat.launcherHover`).
  Only with a mouse: phones can't hover. Instead, on touch screens the
  launcher plays that look by itself, sweep included (the "peek", added
  2026-12-26, FLU-125), on a loop: 3s normal at first, then 3s peek, 7s
  normal, 3s peek…, on the pill and the circle alike. Paused while the chat
  is open (7s normal first when it closes); never with reduced motion.
  `Button` shows its hover look when it has `data-peek`, and what's inside
  follows with `group-data-peek:` (see DECISIONS.md).
- Keyboard focus: handled site-wide (see below), with primary buttons
  overriding the outline color so the ring matches the background rather than
  the button's text color
- **Motion** (added 2026-12-14, FLU-90): changes of size and color (hover, the
  chat launcher shrinking from a pill to a circle) fade over 200ms
  (`transition-all duration-200`), like the Header's color change. Turned off
  for visitors who ask their device for reduced motion
  (`motion-reduce:transition-none`). Built into `Button`, so every button
  follows it.
  **Exception: the chat launcher's shrink** (pill → circle) takes 700ms
  (`duration-700 ease-out`, so it starts moving straight away and slows into
  the circle): 200ms with the width jumping looked abrupt in a screen
  recording, and 500ms ease-in-out still felt quick. Its label folds away (width, fade, gap) instead of
  vanishing, and the button's width follows it.
  **Exception: the Wellness treatments** (added 2026-12-30, FLU-130,
  Kanami's "Wellness with motion" board, see DECISIONS.md). Not the hero,
  only the treatment sections:
  - **Photo zoom on hover:** the photo grows to 103% inside its arch over
    700ms (`ArchPhoto` with `zoomOnHover`:
    `group-hover/arch:scale-[1.03] duration-700 ease-out`). The arch itself
    stays still: no lift, no shadow. Only with a mouse (Tailwind's `hover`
    needs a device that can hover); none with reduced motion.
  - **Fade up on scroll:** each treatment's photo, then its text 150ms later
    (`delay-150`), rises 16px (`translate-y-4`) and fades in over 600ms
    (`duration-600 ease-out`), once, as it's scrolled to. Use
    `RevealOnScroll` with `revealClasses` / `revealLaterClasses`
    (`src/components/ui/RevealOnScroll.tsx` and `revealClasses.ts`).
    Everything is visible without JavaScript, in browsers without
    IntersectionObserver, and for a part already on screen when the page
    opens; with reduced motion nothing is hidden or moves.

## Keyboard focus

Every link and button gets a 2px outline in the text color, 3px away, when it's
reached with the keyboard (`:focus-visible` in `globals.css`). Black on light
sections, white on black ones.

**Exception: primary buttons** set their own outline color, because their text
color would be invisible against the page: black for the default tone, white for
`tone="light"` (see Buttons above).

## Other styles (built-in Tailwind classes, no tokens)

- Corners: pills `rounded-full`, small `rounded-lg` (8px), cards `rounded-2xl`
  (16px)
- Arch-top photos (added 2026-12-30, FLU-130, the Wellness page): 4:5
  (`aspect-4/5`) with an arched top and 16px bottom corners,
  `rounded-[50%_50%_16px_16px/40%_40%_16px_16px]` (CSS:
  `border-radius: 50% 50% 16px 16px / 40% 40% 16px 16px`). Use `ArchPhoto`
  (`src/components/ui/ArchPhoto.tsx`) rather than repeating the class.
- Dark overlay on photos: `bg-brand-black/45` (`/45` = 45% opacity). The
  homepage video has none: only a fade at the top behind the Header
  (`bg-linear-to-b from-brand-black/45 to-transparent`) and a soft radial
  fade behind the motto (FLU-141).
- Divider lines: 1px sand, `border-brand-sand`

## Open questions

None right now.
