// Button: every button on the site. It's a link styled as a button, since every
// button so far goes somewhere (e.g. the Fitco schedule).
// Two variants:
// - primary: filled (the main action)
// - secondary: outlined
// Two tones (for primary buttons):
// - dark (default): black fill with white text, for light/sand backgrounds
// - light: white fill with black text, for dark backgrounds and photos
// Size "large" is taller with bigger text on desktop (the Hero uses it).
// Links to other websites (like Fitco) open in a new tab automatically.
// Tests to write first: Button.test.tsx

import Link from "next/link";
import { ReactNode } from "react";

interface ButtonProps {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
  tone?: "dark" | "light";
  size?: "normal" | "large";
}

export function Button({
  href,
  children,
  variant = "primary",
  tone = "dark",
  size = "normal",
}: ButtonProps) {
  const baseClasses =
    "inline-flex items-center justify-center rounded-full min-h-12 px-6 font-body font-bold text-[15px] uppercase tracking-button";

  const primaryClasses =
    tone === "light"
      ? "bg-brand-white/90 text-brand-black hover:bg-brand-sand focus-visible:outline-brand-white"
      : "bg-brand-black text-brand-white focus-visible:outline-brand-black";

  const variantClasses =
    variant === "primary"
      ? primaryClasses
      : "border-2 border-brand-black text-brand-black hover:bg-brand-sand";

  const sizeClasses =
    size === "large" ? "md:min-h-16 md:px-7 md:text-[19px]" : "";

  // Links to other websites (like Fitco) open in a new tab, so visitors keep
  // the Flux site open. rel stops the new tab from controlling this one.
  const isOutsideLink = href.startsWith("http");

  return (
    <Link
      href={href}
      className={`${baseClasses} ${variantClasses} ${sizeClasses}`}
      target={isOutsideLink ? "_blank" : undefined}
      rel={isOutsideLink ? "noopener noreferrer" : undefined}
    >
      {children}
    </Link>
  );
}
