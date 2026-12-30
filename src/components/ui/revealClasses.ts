// revealClasses: the classes for a part inside RevealOnScroll (FLU-130, the
// Wellness page's treatments). 16px lower and see-through while the box is
// "hidden", then rising and fading in over 600ms (ease-out) once it's
// revealed. With reduced motion, never hidden and never moving, even if the
// setting is switched on after the page opened.
// - Its own file, without "use client", on purpose: a Server Component
//   (WellnessTreatments) uses these strings, and anything other than a
//   component imported from a "use client" file reaches the server as a
//   stand-in function, not the string (seen in Chrome: class="function…").
// - Full class names on purpose: Tailwind only finds classes written out.
// Tests: useRevealOnScroll.test.tsx, WellnessTreatments.test.tsx

export const revealClasses =
  "transition duration-600 ease-out motion-reduce:transition-none group-data-[reveal=hidden]/reveal:translate-y-4 group-data-[reveal=hidden]/reveal:opacity-0 motion-reduce:group-data-[reveal=hidden]/reveal:translate-y-0 motion-reduce:group-data-[reveal=hidden]/reveal:opacity-100";

// The second part (the text) starts a moment after the first (the photo).
export const revealLaterClasses = `${revealClasses} delay-150`;
