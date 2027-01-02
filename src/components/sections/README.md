# components/sections

One file per landing page section, in page order:

1. `Hero`: full-screen photo, motto, tagline, main button
2. `Video`: cycling class video
3. `About`: the studio, with photos
4. `Classes`: sideways-scrolling class cards
5. `Coaches`: sideways-scrolling coach cards
6. `Faq`: questions that open when tapped
7. `CallToAction`: `VisitUs` (map, address, opening hours), then a closing band with a studio photo, View schedule and See prices

The page that will stack them is `src/app/[locale]/page.tsx`.

## Rules

- Build sections from `components/ui` (`Section`, `Heading`, `Button`). Don't restyle them by hand.
  `Hero` and `CallToAction` use their own `<section>`: their photos reach the edges of the
  screen (on phones, for `CallToAction`), which `Section`'s padding would stop. On desktop,
  `CallToAction` keeps to the same 1200px column as `Section`, with white space before the Footer.
- Text never goes straight into the component. Fixed labels come from the dictionary
  (`dict` prop, see `src/dictionaries`); studio content will come from Sanity.
- Each file's top comment says what the section is for. Read it before you start.
- Tests live next to the file (`Hero.test.tsx`). Start from its `it.todo` list (TDD).
