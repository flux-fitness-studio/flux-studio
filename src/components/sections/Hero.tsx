// 1. Hero: the top of the homepage (FLU-141, like the BLOK site): the class
// video first, then the hook on white.
// - Video: full width, 260px tall on phones and 480px on desktop, with no
//   text on it (Video.tsx)
// - Under it, the hook: a small line, the page's main heading (the only h1,
//   with the search words Google reads), one line about the studio, and one
//   button, Book a class, to the Fitco schedule. On desktop the heading is on
//   the left and the line and the button on the right, lined up at the
//   bottom.
// - The words come from Sanity (Studio → Hero), or from the dictionaries
//   while that isn't published (page.tsx decides which).
// - The motto "Échale Mami Dale Papi" left the hero (Kanami, 01-02).
// - data-chat-pill: the chat button stays the "Chat with Fluxbot" pill over
//   the whole hero, video and words (FLU-108). It's the second action, so
//   there's only one button here.
// - pb-[88px] on phones: the chat pill (56px tall, 16px from the bottom of
//   the screen) plus a 16px gap, so it never covers Book a class at the end
//   of the hero.
// Tests to write first: Hero.test.tsx

import { Button } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
import type { HeroText } from "@/lib/sanity/heroSection";
import { Video } from "./Video";

interface HeroProps {
  // The hook's words, from Sanity or the dictionary.
  text: HeroText;
  // The video and its still photo move to Sanity later, so they come in as
  // props. labels: the pause button's words.
  video: {
    src: string;
    poster: string;
    labels?: { pause: string; play: string };
  };
  // Where Book a class goes: the Fitco schedule (src/lib/site.ts).
  bookHref: string;
}

export function Hero({ text, video, bookHref }: HeroProps) {
  return (
    <section data-chat-pill className="bg-brand-white text-brand-black">
      <Video src={video.src} poster={video.poster} labels={video.labels} />
      <div className="px-gutter pt-8 pb-[88px] md:px-gutter-lg md:pt-14 md:pb-section-lg">
        <div className="mx-auto grid max-w-content gap-3.5 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-end md:gap-16">
          <div className="flex flex-col gap-3.5 md:gap-5">
            <p className="text-label font-bold tracking-label uppercase md:text-label-lg">
              {text.eyebrow}
            </p>
            <Heading level={1}>{text.title}</Heading>
          </div>
          {/* items-start: the button keeps its own width instead of
              stretching across the column. */}
          <div className="flex flex-col items-start gap-6 md:pb-2">
            <p>{text.body}</p>
            <Button href={bookHref} size="large">
              {text.book}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
