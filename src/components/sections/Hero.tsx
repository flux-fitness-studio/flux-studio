// 1. Hero: the top of the homepage (FLU-141, like the BLOK site): the class
// video fills the first screen, then the hook on white.
// - Video: the whole first screen on phones and desktop, with no text on it
//   (Video.tsx)
// - Under it, one centered column: the page's main heading (the only h1), a
//   short hook, and right under it one button, Book a class, to the Fitco
//   schedule. No small line or class line: We are Flux, right below, says
//   what the studio is. The search words stay in the Google title
//   (meta.title in the dictionaries).
// - The words come from Sanity (Studio → Hero), or from the dictionaries
//   while that isn't published (page.tsx decides which).
// - data-chat-pill: the chat button stays the "Chat with Fluxbot" pill over
//   the whole hero, video and words (FLU-108). It's the second action, so
//   there's only one button here.
// - pb-[88px] / md:pb-[104px]: the chat pill (56px tall, 16px from the
//   bottom of the screen on phones, 30px from 768px) plus a 16px gap, so at
//   the end of the hero the pill never covers the centered button.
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
      <div className="px-gutter pt-section pb-[88px] md:px-gutter-lg md:pt-section-lg md:pb-[104px]">
        {/* size="hook": 40px phones, 72px tablets, 96px from 1024px, so
            the hook is two lines at most. */}
        <div className="mx-auto flex max-w-content flex-col items-center gap-8 text-center md:gap-10">
          <Heading level={1} size="hook">
            {text.title}
          </Heading>
          <Button href={bookHref} size="large">
            {text.book}
          </Button>
        </div>
      </div>
    </section>
  );
}
