// Photo links: turns a photo saved in Sanity into a web address the browser can
// load. Sanity's image server crops and resizes the photo from instructions in
// the address, so the website gets exactly the square it shows.
// Docs: node_modules/@sanity/image-url/README.md
import { createImageUrlBuilder } from "@sanity/image-url";

// A photo the way Sanity sends it: which file, plus the part the owner marked
// to keep in view (hotspot) and any crop she set in the Studio.
export type SanityPhoto = {
  asset: { _ref: string };
  hotspot?: { x: number; y: number; width: number; height: number };
  crop?: { top: number; bottom: number; left: number; right: number };
};

// Same project and dataset as the connection (client.ts).
const builder = createImageUrlBuilder({
  projectId: process.env.SANITY_PROJECT_ID ?? "",
  dataset: process.env.SANITY_DATASET ?? "",
});

// A 1200 × 1200 square of the photo, cut around the marked spot.
// 1200 is twice the largest size the website shows, so it stays sharp on
// high-resolution screens. auto("format") lets Sanity send a smaller file
// type (like WebP) to browsers that support it.
export function squarePhotoUrl(photo: SanityPhoto): string {
  return builder.image(photo).width(1200).height(1200).auto("format").url();
}

// A 1200 × 1500 photo (4:5), cut around the marked spot: for the Classes
// page, whose cards and sections are 4:5 boxes. The photo fills its box
// exactly, so the page doesn't trim it again and the marked spot stays in view.
export function portraitPhotoUrl(photo: SanityPhoto): string {
  return builder.image(photo).width(1200).height(1500).auto("format").url();
}

// A 1200 × 900 photo (4:3), cut around the marked spot: for the coach
// pop-up on phones (FLU-127), where the photo sits in a 4:3 box above the
// text. Like portraitPhotoUrl, it fills its box exactly, so it isn't trimmed
// a second time and the coach's face stays in view.
export function landscapePhotoUrl(photo: SanityPhoto): string {
  return builder.image(photo).width(1200).height(900).auto("format").url();
}

// A 1200 × 630 photo, cut around the marked spot: the picture shown when
// someone shares a page's link (WhatsApp, Facebook, Instagram), FLU-137.
// Always a JPEG: not every app that shows link previews shows WebP, and
// those apps don't say which formats they take, so auto("format") can't help.
export function sharePhotoUrl(photo: SanityPhoto): string {
  return builder.image(photo).width(1200).height(630).format("jpg").url();
}
