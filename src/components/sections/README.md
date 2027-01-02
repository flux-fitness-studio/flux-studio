# components/sections

One file per landing page section, in page order:

1. `Hero`: the class video (`Video`) filling the first screen, with the motto
   on it; then a left-aligned block: the big hook line, the page's h1, a
   paragraph, Book a class and See prices (FLU-141). Words from Sanity, or
   the dictionaries until that's published
2. `About`: the studio, with photos
3. `Classes`: sideways-scrolling class cards
4. `Coaches`: sideways-scrolling coach cards
5. `Faq`: questions that open when tapped
6. `CallToAction`: `VisitUs` (map, address, opening hours), then a closing band with a studio photo, View schedule and See prices

The page that will stack them is `src/app/[locale]/page.tsx`.

Used on other pages: `ClassDetails` and `ClassMatch` (Classes), `CoachDialog` (Coaches),
`WeekSchedule` (Schedule: the day picker and that day's classes, FLU-142) and
`PricingPlans` (Pricing: the pack cards, FLU-144). Those two hold each page's list on
its own, so a Fitco widget (Web Integrada) could take its place later.

## Rules

- Build sections from `components/ui` (`Section`, `Heading`, `Button`). Don't restyle them by hand.
  `Hero` and `CallToAction` use their own `<section>`: their photos reach the edges of the
  screen (on phones, for `CallToAction`), which `Section`'s padding would stop. On desktop,
  `CallToAction` keeps to the same 1200px column as `Section`, with white space before the Footer.
- Text never goes straight into the component. Fixed labels come from the dictionary
  (`dict` prop, see `src/dictionaries`); studio content will come from Sanity.
- Each file's top comment says what the section is for. Read it before you start.
- Tests live next to the file (`Hero.test.tsx`). Start from its `it.todo` list (TDD).
