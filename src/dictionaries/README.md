# dictionaries

Fixed site text (button labels, section titles) in both languages:
`en.json` and `es.json`. Studio content (classes, coaches, FAQ) will come from Sanity instead.

Both files start empty (`{}`). JSON can't hold comments, so the plan lives here.

## How it works

Each file uses the **same names** (keys) with different text:

- `en.json`: `"header": { "schedule": "Schedule" }`
- `es.json`: `"header": { "schedule": "Horarios" }`

A page loads the file for its language (with the helper in `src/lib/i18n.ts`) and
passes the text to its components. Components never contain text themselves.

## Text we'll need

Group keys by the component that uses them:

- `meta`: page title and description for search engines
- `header`: "Schedule", "Prices", "Join Flux", and the phone menu's button
  labels. "EN / ES" is the same in both languages, so `LanguageToggle` holds it.
- `hero`: the motto on the video (`motto`, the same in both), the hook line
  (`hook`), the h1 (`title`), the paragraph (`body`) and the buttons (`book`,
  `prices`), used
  until the Studio's Hero entry is published (FLU-141); `tagline` (unused);
  `imageAlt`, the share picture's description (`og-image.jpg`, `src/lib/seo.ts`)
- `video`, `about`, `classes`, `coaches`, `faq`: section titles (`about` also needs
  "Address" and "Opening hours")
- `callToAction`: closing line, "View schedule" and "See prices", photo description
- `footer`: "Book a class", "Packages", "Studio policies", "Privacy policy"
- `policies`, `privacy`: page titles

## Rules

- Add every key to **both** files, in the same place.
- **Machine-translated placeholder:** the Spanish `hero` words (not the motto or the buttons) and
  `meta.title` (FLU-141) are a machine translation until a native speaker
  checks them. Keep this note until they have.
