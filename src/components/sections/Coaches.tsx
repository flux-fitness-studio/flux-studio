// 5. Coaches: one card per coach sliding in the Marquee (components/ui/Marquee),
// the same row as Classes.
//
// Props, like About: { content }
// - content: { title, intro, coaches }, already in the visitor's language.
//   Show the title (<Heading>) and the intro under it. No small label above
//   the title (decided 12-03, like BLOK).
// - coaches: each { name, src, alt, classes }. Show them in the order they
//   come in (the Order set in the Studio).
//
// Where the content comes from
// - The 12 coaches and the section heading live in Sanity (Studio → Coaches).
//   getCoaches(locale) in src/lib/sanity/coaches.ts fetches them and gives
//   this shape (build it first, test first, like getAbout).
// - In page.tsx: <Coaches content={coaches} /> after Classes.
//
// Each card
// - A round portrait: a wrapper with `relative aspect-square rounded-full
//   overflow-hidden`, and next/image inside with `fill` and `object-cover`.
//   src is already cut around the face the owner chose in the Studio
//   (squarePhotoUrl in image.ts), so use it as-is.
// - The name
// - The classes they teach under the name, joined with " · " (for example
//   "Bike & Beats · Sculpt & Pulse"). Class names are never translated, so
//   put translate="no" on them (like the motto in Hero.tsx).
// - No role, description or button.
//
// The Marquee
// - Wrap the cards in <Marquee ariaLabel={content.title}>. The label is read
//   out when a visitor has reduced motion on and the row becomes scrollable.
//
// The cards are built right here in Coaches.tsx, not as a separate CoachCard
// component (decided 12-05, like Classes): they're only used in this section.
// The coach's classes stay checkboxes in the Studio for launch (coach.ts).
// Tests to write first: Coaches.test.tsx
