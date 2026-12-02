// 4. Classes: 6 class cards sliding in the Marquee (components/ui/Marquee),
// like the BLOK site's classes section.
// - Each card: a photo with the class name on top as real text, not baked
//   into the photo, so Google can read it and it can change without editing
//   the image
// - The cards come from the dictionary as a prop: dict.classes.items, each
//   { name, image, imageAlt }. The photos are in public/images/classes/.
// - They stay in the repo for launch, not Sanity. To rename a class or swap a
//   photo, edit en.json and es.json (and the file in public/images/classes/).
// - No description or button on the cards. A full classes page may come later.
// Will need a ClassCard component in components/ui (ask the team first).
// Tests to write first: Classes.test.tsx
