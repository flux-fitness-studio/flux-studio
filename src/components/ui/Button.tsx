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
// Links to other websites (like Fitco) open in a new tab automatically.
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
}

// Without href: a native <button>, with everything a <button> accepts
// (onClick, type, ref, aria-label, aria-expanded…) except its own styling.
interface NativeButtonProps
  extends
    SharedProps,
    Omit<ComponentPropsWithRef<"button">, keyof SharedProps | "className"> {
  href?: undefined;
}

type ButtonProps = LinkButtonProps | NativeButtonProps;

export function Button(props: ButtonProps) {
  const { variant = "primary", tone = "dark", size = "normal" } = props;
  const baseClasses =
    "inline-flex items-center justify-center rounded-full font-body font-bold text-[15px] uppercase tracking-button transition-all duration-200 motion-reduce:transition-none";

  const primaryClasses =
    tone === "light"
      ? "bg-brand-white/90 text-brand-black hover:bg-brand-sand focus-visible:outline-brand-white"
      : "bg-brand-black text-brand-white focus-visible:outline-brand-black";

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

  const { href, children } = props;

  // Links to other websites (like Fitco) open in a new tab, so visitors keep
  // the Flux site open. rel stops the new tab from controlling this one.
  const isOutsideLink = href.startsWith("http");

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
