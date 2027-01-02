// 1. Hero: the top of the homepage (FLU-141, like BLOK's homepage).
// - The class video fills the first screen (Video.tsx), with the motto
//   "Échale Mami / Dale Papi" centered on it, as large as the old hero motto.
//   Soft shading sits behind the motto only, so it's readable on a bright
//   frame; there's no dark layer over the whole video.
// - Under it, one left-aligned block in the 1200px content column: the hook
//   line, huge ("Fitness Powered By The Beat."), then the page's only h1,
//   smaller: the keyword heading Google reads (the Google title starts with
//   it). Then a short paragraph and two buttons: Book a class (our Schedule
//   page) and See prices (our Pricing page), like the CTA section.
// - The motto is plain text (a <p>), not a heading, so the keyword h1 stays
//   the only one. The hook line is a <p> too: it's how it looks, not what
//   the page is about.
// - The words come from Sanity (Studio → Hero), or from the dictionaries
//   while that isn't published (page.tsx decides which).
// - White, not sand: BRAND.md keeps sand backgrounds for the Footer (and the
//   Feral Flow strip), and Button's hover is sand, so it'd vanish on sand.
// - data-chat-pill: the chat button stays the "Chat with Fluxbot" pill over
//   the whole hero, video and words (FLU-108).
// - pb-[88px] / md:pb-[104px]: the chat pill (56px tall, 16px from the
//   bottom of the screen on phones, 30px from 768px) plus a 16px gap, so at
//   the end of the hero the pill never covers the buttons.
// Tests to write first: Hero.test.tsx

import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import type { HeroText } from "@/lib/sanity/heroSection";
import { Video } from "./Video";

interface HeroProps {
  // The hero's words, from Sanity or the dictionary.
  text: HeroText;
  // The video and its still photo move to Sanity later, so they come in as
  // props. labels: the pause button's words.
  video: {
    src: string;
    poster: string;
    labels?: { pause: string; play: string };
  };
  // Where the buttons go: this language's Schedule and Pricing pages
  // ("/en/schedule", "/en/pricing", FLU-142/144).
  bookHref: string;
  pricesHref: string;
}

export function Hero({ text, video, bookHref, pricesHref }: HeroProps) {
  return (
    <section data-chat-pill className="bg-brand-white text-brand-black">
      <Video src={video.src} poster={video.poster} labels={video.labels}>
        {/* relative: the shading sits behind the motto, not over the video. */}
        <div className="relative px-gutter text-center text-brand-white">
          {/* Soft shading only around the motto: a dark oval that fades out
              (closest-side: it ends at the box's edges), bigger than the
              words so it has no visible edge. */}
          <div
            data-testid="motto-shade"
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-10 -inset-y-16 bg-[radial-gradient(closest-side,rgb(0_0_0/0.45),transparent)]"
          />
          {/* block: each line on its own line. The {" "} keeps a space between
              them for screen readers. Line 2 is brand sand.
              lang="es": screen readers say it with a Spanish voice, even on /en.
              translate="no": Chrome and Google Translate leave it as it is
              when a visitor translates the page. */}
          <p
            lang="es"
            translate="no"
            className="relative font-heading text-heading-1 md:text-heading-hero-lg"
          >
            <span className="block">{text.motto[0]}</span>{" "}
            <span className="block text-brand-sand">{text.motto[1]}</span>
          </p>
        </div>
      </Video>
      <div className="px-gutter pt-section pb-[88px] md:px-gutter-lg md:pt-section-lg md:pb-[104px]">
        {/* items-start: left-aligned, like BLOK. */}
        <div className="mx-auto flex max-w-content flex-col items-start">
          {/* The hook line: huge, but two lines at most (40px phones, 72px
              tablets, 96px from 1024px). */}
          <p className="font-heading text-heading-2 md:text-heading-1-lg lg:text-heading-hero-lg">
            {text.hook}
          </p>
          {/* size="small": the h3 size (24px / 32px), a subheading under the
              hook, though it's the page's h1. */}
          <div className="mt-5 md:mt-8">
            <Heading level={1} size="small">
              {text.title}
            </Heading>
          </div>
          <p className="mt-4 max-w-[40rem] md:mt-5">{text.body}</p>
          {/* Phones: one above the other, both full width. 768px up: side by
              side, like the CTA section. */}
          <div className="mt-8 grid w-full gap-3 md:flex md:w-auto md:flex-wrap md:mt-10">
            <Button href={bookHref} size="large">
              {text.book}
            </Button>
            <Button href={pricesHref} variant="secondary" size="large">
              {text.prices}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
