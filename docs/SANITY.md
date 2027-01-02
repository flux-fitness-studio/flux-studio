# Sanity

Sanity is where the owner edits the website's text and photos, without code. She types in the **Studio** (an editing website), Sanity saves it in its cloud, and our pages read it from there.

> **Building components? This box is all you need.**
>
> - Your component gets its content as **props**, like always. Build it with made-up data.
> - Later, a page fetches the real content from Sanity and passes it in. You don't change anything.
> - Images will be a URL on Sanity's image server (`https://cdn.sanity.io/…`) instead of a path like `/images/hero.webp`. To your component, it's still just a `src` string.
> - About and class photos are **square**: a wrapper with `relative aspect-square`, and `next/image` inside with `fill` and `object-cover`.

Everything below is for whoever maintains the Studio's forms.

---

## Forms vs. entries

We write each **form** once, in code. The owner fills it in as many times as she needs, and each filled-in form is an **entry**.

```
studio/schemaTypes/coach.ts (code)     In the Studio (the owner)
┌─────────────────────────┐            ┌─────────────────┐
│ Name                    │     →      │ Ana             │  ← entry
│ Photo + alt text (EN/ES)│            │ Luis            │  ← entry
│ Classes (checkboxes)    │            └─────────────────┘
│ Order                   │
└─────────────────────────┘
```

Like a database table: the form defines the columns, and the owner adds the rows. **A new coach is a new entry, not a code change.** The code for a form is called a **schema**.

## Where it lives

- `studio/`: the Studio, with its own `package.json`. Copy `.env.example` to `.env.local` (ask Kanami for the values).
- `studio/schemaTypes/<form>.ts`: one file per form, with a `<form>.test.ts` next to it.
- `studio/schemaTypes/index.ts`: the list of forms. **A form only works in the Studio once it's in this list.**
- `studio/structure.ts`: the sidebar, one folder per landing-page section. **A form only shows in the sidebar once it's added to a folder here.** A form with a single entry (like each section heading) also goes in `singleEntries`, which hides it from "Create new" and removes Duplicate.

## Reading a form

A form is a `defineType`. Each box on it is a `defineField`. Use `coach.ts` as the example.

| `type`        | The owner sees                    |
| ------------- | --------------------------------- |
| `"string"`    | A one-line text box               |
| `"text"`      | A paragraph box                   |
| `"number"`    | A number box                      |
| `"image"`     | A photo upload                    |
| `"reference"` | A picker that points to an entry  |
| `"array"`     | A list she can add to and reorder |

- An `array` of `"string"` with `options.list` shows as checkboxes (Coach's classes).

- `group` puts the field on a tab (English, Español, Shared).
- `validation: (rule) => rule.required()` means she can't publish while it's empty. `.max(120)` limits the length so text can't break the layout.
- To choose fields, look at the design and list what one card shows. Text shown in both languages gets an `En` and an `Es` field.

## Adding or changing a form (tests first)

1. **Red:** write `<form>.test.ts` (copy the helpers from `coach.test.ts`) and watch it fail.
2. **Green:** write `<form>.ts` until the tests pass, then add it to `index.ts` and to a folder in `structure.ts`.
3. **Look:** run the Studio and check the form. Then open a PR into `dev`.

From the `studio/` folder:

```bash
npm run dev
```

```bash
npm test -- --run
```

## The hero's words (FLU-141): first-time setup

The form `heroSection` (Studio → **Hero** → **Top of the homepage**) holds the hero's words: the motto on the video, the hook line, the page's main heading (the H1), the paragraph, and the two buttons' words. Until its entry is published, the homepage shows the same words from `src/dictionaries/`, so the code can go live first. Do these after the PR is merged, in this order, from the `studio/` folder:

1. **Back up** the dataset first (to the private backups folder, never this repo):

   ```bash
   npx sanity dataset export production <private-backups-folder>/sanity-YYYY-MM-DD-before-hero.tar.gz
   ```

2. **Deploy the Studio**, so the Hero folder shows up:

   ```bash
   npm run deploy
   ```

3. **Fill in the entry** in the Studio: Hero → Top of the homepage. Copy the words from `hero` in `src/dictionaries/en.json` (English tab) and `es.json` (Español tab): `motto` (Motto, lines 1 and 2), `hook` (Hook), `title` (Heading), `body` (Paragraph), `book` (Button 1) and `prices` (Button 2). Then **Publish**. The Spanish is a machine-translated placeholder: a native speaker checks it later.
4. **Check** `/en` and `/es`: the words match. Change one word in the Studio, publish, and see it on the site within a few minutes (it's cached for minutes, like the other sections).

Fluxbot doesn't read this entry, so the chat webhook's filter doesn't change.

## Weekly timetable (FLU-145): first-time setup

The form `weeklySchedule` (Studio → **Schedule** → **Weekly timetable**) holds Flux's fixed weekly classes: one row per class, with the day, start time (24-hour, studio time), length in minutes, which of the 3 classes, and an optional focus in English and Spanish (like "Upper Body"). The `/schedule` page (FLU-142) reads it with `getWeeklySchedule` (`src/lib/sanity/schedule.ts`), so the page always has something to show even when Fitco doesn't answer. Bookings and spots stay in Fitco: **a change here doesn't change Fitco**, so change both.

Instead of typing 25 rows, import the seed file `studio/seed/weeklySchedule.ndjson`: the timetable read from Fitco on 2027-01-02 (its test, `weeklySchedule.test.ts` next to it, checks it against that list). Do these after the PR is merged, in this order, from the `studio/` folder:

1. **Back up** the dataset first (to the private backups folder, never this repo):

   ```bash
   npx sanity dataset export production <private-backups-folder>/sanity-YYYY-MM-DD-before-schedule.tar.gz
   ```

2. **Deploy the Studio**, so the Schedule folder shows up:

   ```bash
   npm run deploy
   ```

3. **Import the seed** (it publishes the entry straight away). `--missing` skips it if a `weeklySchedule` entry already exists, so it can't overwrite the owner's edits:

   ```bash
   npx sanity dataset import seed/weeklySchedule.ndjson production --missing
   ```

4. **Check** in the Studio: Schedule → Weekly timetable shows 25 rows, like "Monday 07:00 · Bike & Beats". The Spanish focus names are machine-translated placeholders (Tren inferior, Tren superior, Cuerpo completo, Funcional cuerpo completo, Glúteos + core, Hombros + abs, Funcional GAP): a native speaker checks them later.

Fluxbot doesn't read this entry, so the chat webhook's filter doesn't change.

## Pricing page (FLU-144): first-time setup

The form `pricingPage` (Studio → **Pricing** → **Packs and prices**) holds the Pricing page (`/en/pricing`, `/es/pricing`): a title and intro, then one entry per class pack or membership, with its name, price in pesos, an optional short description and "valid for" line, an optional Fitco buy link, and a **Highlight** switch (a black card with a "Most popular" label). Until its entry is published, the page shows the title and intro from `pricing` in `src/dictionaries/` and a "See prices on Fitco" button, so the code can go live first.

Buying still happens on Fitco, in the same tab (FLU-143). **The prices here are what visitors see, so whenever a price changes on Fitco, change it here too.**

`studio/seed/pricingPage.ndjson` has the first prices, read from the public Fitco plans page (flux.fitcolatam.com/plans) on 2027-01-02. It's a **draft**: nothing shows on the site until it's published. Do these after the PR is merged, in this order, from the `studio/` folder:

1. **Back up** the dataset first (to the private backups folder, never this repo):

   ```bash
   npx sanity dataset export production <private-backups-folder>/sanity-YYYY-MM-DD-before-pricing.tar.gz
   ```

2. **Deploy the Studio**, so the Pricing folder shows up:

   ```bash
   npm run deploy
   ```

3. **Import the seed** as a draft. `--missing` skips it if a Pricing page entry already exists, so it never overwrites Charlotte's changes:

   ```bash
   npx sanity dataset import seed/pricingPage.ndjson production --missing
   ```

4. **Check it with Charlotte** in the Studio (Pricing → Packs and prices): the prices, which packs to show, the Spanish, and which pack (if any) gets **Highlight**. Fitco has **two different 6-month Member's Club plans**: the seed has "Flux Member's Club: 6 months" at $1,700 a month, and leaves out the separate 6-month subscription at $2,500 a month (the same per month as the 1-month Member's Club), for Charlotte to decide. Also left out of the seed on purpose, to add if she wants them: the Flux + Renace and Flux + Marea partner packs, and the Jingle Bell Rock Christmas class. What the "Flux card" (tarjeta Flux) in the 4, 8 and 10-class packs is, she can say in the description.
5. **Buy links (optional):** on Fitco, open each pack's buy page and paste its address (`https://flux.fitcolatam.com/buy/<id>`, which works signed out) into **Fitco buy link**. Without one, the pack's Buy button opens the Fitco plans page.
6. **Publish**, then check `/en/pricing` and `/es/pricing`: every pack with its price. Change a price in the Studio, publish, and see it on the site within a few minutes (it's cached for minutes, like the other pages).

Fluxbot doesn't read this entry, so the chat webhook's filter doesn't change.

## Rules

- **Datasets are public** on our free plan. Nothing private goes in Sanity.
- **Never rename a form's `name` once entries exist.** Saved entries would disappear from the Studio.

More: [Sanity docs](https://www.sanity.io/docs) (look for "Schema types") and [Sanity Learn](https://www.sanity.io/learn).
