# components/layout

Pieces that appear on **every page**. They'll be used in `src/app/[locale]/layout.tsx`.

- `Header`: from 1024px, the logo and the links (Classes, Schedule, Prices, Coaches, Wellness) on the left, Join Flux and `LanguageToggle` on the right; below that, the links are in `MobileMenu`. No sign-in (Fitco handles accounts).
- `LanguageToggle`: switches between `/en` and `/es`.
- `Footer`: logo + a short description, booking links, Instagram, and the © year with the policy links.

Each file has a comment describing what to build. Start from its test file's
`it.todo` list (TDD).

Same rules as the other component folders: build from `components/ui`, text from the
dictionary, a test file next to each component.
