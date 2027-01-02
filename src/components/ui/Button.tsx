// Button: every button on the site.
// - With href: a link styled as a button, for buttons that go somewhere (e.g.
//   the Fitco schedule)
// - Without href: a real <button>, for actions that stay on the page (e.g.
//   opening the chat window). It takes onClick, type ("button" by default, or
//   "submit" in a form), a ref (to move focus to it) and aria-* attributes.
// Two variants:
// - primary: filled (the main action)
// - secondary: outlined
// Two tones:
// - dark (default), for light/sand backgrounds: black fill with white text, or
//   a black outline and text
// - light, for dark backgrounds and photos: white fill with black text, or a
//   white outline and text
// Size "small" is 44px tall, for the nav bar (Join Flux).
// Size "large" is taller with bigger text on desktop (the Hero uses it).
// Size "icon" is a 56px circle for a single icon (the chat launcher). Give it
// an aria-label, since there's no text to read out.
// Changes of size and color (hover, the chat launcher shrinking) fade over
// 200ms, like the Header; not for visitors who turned on reduced motion.
// Every button shows the pointer (hand) cursor: Tailwind v4 gives a <button>
// the plain arrow by default (FLU-108).
// Every button is a hover group (group), so what's inside it can change when
// the button itself is hovered, with group-hover: (the chat launcher's robot
// icon and "Ask me anything", FLU-108).
// data-peek (FLU-125): a primary <button> (not a link: Button with href
// doesn't take it) with data-peek="" shows its hover look without a hover,
// for the chat launcher's looping peek on phones (useLauncherPeek.ts).
// What's inside follows with group-data-peek:.
// Links to other websites (like Fitco) open in a new tab automatically.
// newTab={false} keeps one in the same tab: the Pricing page's buy buttons
// (FLU-143/144), so the Back button returns to Flux.
// Tests to write first: Button.test.tsx

import Link from "next/link";
import { ComponentPropsWithRef, ReactNode } from "react";

// What every button takes, link or not.
interface SharedProps {
  children: ReactNode;
  variant?: "primary" | "secondary";
  tone?: "dark" | "light";
  size?: "small" | "normal" | "large" | "icon";
}

// With href: a link.
interface LinkButtonProps extends SharedProps {
  href: string;
  // Links to other websites open in a new tab unless this is false.
  newTab?: boolean;
}

// Without href: a native <button>, with everything a <button> accepts
// (onClick, type, ref, aria-label, aria-expanded…) except its own styling.
interface NativeButtonProps
  extends
    SharedProps,
    Omit<ComponentPropsWithRef<"button">, keyof SharedProps | "className"> {
  href?: undefined;
  // Shows the primary hover look without a hover (FLU-125): "" for on, left
  // out for off, like a true/false HTML attribute.
  "data-peek"?: "";
}

type ButtonProps = LinkButtonProps | NativeButtonProps;

export function Button(props: ButtonProps) {
  const { variant = "primary", tone = "dark", size = "normal" } = props;
  const baseClasses =
    "group inline-flex cursor-pointer items-center justify-center rounded-full font-body font-bold text-[15px] uppercase tracking-button transition-all duration-200 motion-reduce:transition-none";

  // The primary button's hover (FLU-108, BRAND.md), the same in both tones:
  // a layer (its ::before) sweeps in diagonally from the bottom left corner,
  // the text and icon change colour, and a thin ring keeps the edge visible.
  // - Black button: brand-sand to brand-white, black text, black ring (on the
  //   white page)
  // - White button (over photos and dark sections, like the chat pill):
  //   brand-sand to brand-black, white text, white ring (on the dark
  //   background). The black arrives at 80% (to-80%), not the far corner, so
  //   the white text stays readable where it crosses the sand corner (at
  //   least 5.3:1; 4.2:1 without it).
  // - relative + isolate: the layer sits on the button's fill but under the
  //   text (-z-10 inside the button's own layer)
  // - overflow-hidden: clips the layer to the pill (or circle) shape. Only
  //   the layer can stick out: the button's width always follows its content,
  //   so nothing inside is cut off, even while the chat launcher shrinks.
  //   Its own focus outline and ring are drawn outside and aren't clipped.
  // - Reduced motion: the layer appears at once instead of sliding.
  // - data-peek: the same look without a hover (FLU-125). Unlike hover:,
  //   it also works on touch screens.
  const sweep =
    "relative isolate overflow-hidden before:absolute before:inset-0 before:-z-10 before:bg-linear-to-br before:from-brand-sand before:-translate-x-full before:translate-y-full before:transition-transform before:duration-300 before:ease-out motion-reduce:before:transition-none hover:before:translate-x-0 hover:before:translate-y-0 hover:ring-1 data-peek:before:translate-x-0 data-peek:before:translate-y-0 data-peek:ring-1";

  const primaryClasses =
    tone === "light"
      ? `bg-brand-white/90 text-brand-black focus-visible:outline-brand-white ${sweep} before:to-brand-black before:to-80% hover:text-brand-white hover:ring-brand-white data-peek:text-brand-white data-peek:ring-brand-white`
      : `bg-brand-black text-brand-white focus-visible:outline-brand-black ${sweep} before:to-brand-white hover:text-brand-black hover:ring-brand-black data-peek:text-brand-black data-peek:ring-brand-black`;

  // Light: the text turns black on hover, because white on sand is hard to read.
  const secondaryClasses =
    tone === "light"
      ? "border-2 border-brand-white text-brand-white hover:bg-brand-sand hover:text-brand-black focus-visible:outline-brand-white"
      : "border-2 border-brand-black text-brand-black hover:bg-brand-sand";

  const variantClasses =
    variant === "primary" ? primaryClasses : secondaryClasses;

  // Full class names on purpose: Tailwind only finds classes written out in full.
  const sizes = {
    small: "min-h-11 px-5",
    normal: "min-h-12 px-6",
    large: "min-h-12 px-6 md:min-h-16 md:px-7 md:text-[19px]",
    // A 56px circle: no padding, the icon sits in the middle. At least 56 × 56
    // rather than a fixed size, so the width follows the content and the chat
    // launcher can shrink into the circle smoothly (a fixed width jumps).
    icon: "min-h-14 min-w-14 shrink-0",
  };
  const sizeClasses = sizes[size];

  const className = `${baseClasses} ${variantClasses} ${sizeClasses}`;

  // No href: a real <button>. The rest of the props (onClick, ref, aria-*)
  // go straight onto it.
  if (props.href === undefined) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- taken out so they don't end up on the <button>
    const { children, variant, tone, size, href, type, ...buttonProps } = props;
    return (
      <button type={type ?? "button"} className={className} {...buttonProps}>
        {children}
      </button>
    );
  }

  const { href, children, newTab = true } = props;

  // Links to other websites (like Fitco) open in a new tab, so visitors keep
  // the Flux site open, unless newTab is false. rel stops the new tab from
  // controlling this one.
  const isOutsideLink = href.startsWith("http") && newTab;

  return (
    <Link
      href={href}
      className={className}
      target={isOutsideLink ? "_blank" : undefined}
      rel={isOutsideLink ? "noopener noreferrer" : undefined}
    >
      {children}
    </Link>
  );
}
