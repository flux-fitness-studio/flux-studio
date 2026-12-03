// Footer: the bottom of every page.
// - Logo + motto ("Échale Mami Dale Papi"). In the dictionaries it's two lines;
//   to show it as one: hero.motto.join(" ")
// - Contact: address, WhatsApp/phone, email, opening hours (same as the About
//   section; keeping them identical everywhere helps local search)
// - Book: "Book a class" and "Packages" (links to Fitco, from src/lib/site.ts).
//   Fitco links (booking and payment) must open in a NEW browser tab, never on
//   this page, so visitors still have the Flux site open when they're done.
//   These are plain links, not Buttons, so add target="_blank"
//   rel="noopener noreferrer" to them yourself (Button does it automatically).
// - Social: Instagram
// - Policies: Studio policies, Privacy policy (in the current language)
// - © year Flux Fitness Studio
// No newsletter for the MVP.
// Because of FloatingButton (the "Book a class" button that floats over every section):
// - Leave empty space at the bottom (about 120px), so the button doesn't cover the
//   last lines. It's up to 64px tall and sits 26px above the bottom of the screen.
// - If the Footer is black, add data-dark to its <footer> tag, so the button turns
//   white over it. (Section does this by itself, but only if the Footer uses Section.)
// Tests to write first: Footer.test.tsx
