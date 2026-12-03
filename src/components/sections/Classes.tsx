// 4. Classes: 6 class cards sliding in the Marquee (components/ui/Marquee),
// like the BLOK site's classes section.
// - Each card: a photo with the class name on top as real text, not baked
//   into the photo, so Google can read it and it can change without editing
//   the image
// - The cards come from the dictionary as a prop: dict.classes.items, each
//   { name, image, imageAlt }. The photos are in public/images/classes/.
// - They stay in the repo for launch, not Sanity. To rename a class or swap a
//   photo, edit en.json and es.json (and the file in public/images/classes/).
// - No description or button on the cards. A full classes page comes after the
//   landing page launches, with more about each class.
// The cards are built right here in Classes.tsx, not as a separate component:
// they're only used in this section, and the classes page will have its own
// layout.
// Tests to write first: Classes.test.tsx
