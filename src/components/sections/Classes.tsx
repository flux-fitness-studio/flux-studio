// 4. Classes: 6 class cards sliding in the Marquee (components/ui/Marquee),
// like the BLOK site's classes section.
// - Each card: a photo with the class name on top as real text, not baked
//   into the photo, so Google can read it and it can change without editing
//   the image
// - Props, like Faq: { dict, items }. dict.classes gives the heading; items is
//   the list of cards, each { name, image, imageAlt }, one card per photo.
// - The classes now live in Sanity (Classes folder in the Studio), so the
//   owner can swap and crop the photos. Until the website reads from Sanity
//   (FLU-65), build and test with dict.classes.items as the items: same shape.
//   Later the page passes Sanity's classes in instead, and nothing here changes.
// - Photos are square, the same as the About photos: give each <img>
//   `aspect-square object-cover` so photos of any shape fill the same square
//   frame. On Sanity photos the owner sets what stays in frame (the hotspot).
// - No description or button on the cards. A full classes page comes after the
//   landing page launches, with more about each class.
// The cards are built right here in Classes.tsx, not as a separate component:
// they're only used in this section, and the classes page will have its own
// layout.
// Tests to write first: Classes.test.tsx
