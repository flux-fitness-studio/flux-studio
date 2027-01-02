// Heading: every title on the site, in the brand heading font at fixed sizes.
// Levels:
// - 1: the page's main title (only one per page)
// - 2: section titles (the default)
// - 3: card titles
// Size "hero" makes a title bigger on desktop (96px). Not used since FLU-141.
// Size "long" keeps the level's tag at 40px on phones (the h2 size) and the
// h1's 72px on desktop: the homepage's long search heading (FLU-141), so it
// fits in four lines on a phone.
// Size "small" keeps the level's tag but uses the h3 size: subheadings inside
// a text page (RichText), so they stay h2 for screen readers without
// competing with the page title.
// Tests to write first: Heading.test.tsx

type HeadingProps = {
  children: React.ReactNode;
  level?: 1 | 2 | 3;
  size?: "hero" | "long" | "small";
};

// Full class names on purpose: Tailwind only finds classes written out in full.
const sizes = {
  1: "font-heading text-heading-1 md:text-heading-1-lg",
  2: "font-heading text-heading-2 md:text-heading-2-lg",
  3: "font-heading text-heading-3 md:text-heading-3-lg",
};

const heroSize = "font-heading text-heading-1 md:text-heading-hero-lg";
const longSize = "font-heading text-heading-2 md:text-heading-1-lg";

function sizeClasses(level: 1 | 2 | 3, size: HeadingProps["size"]) {
  if (size === "hero") return heroSize;
  if (size === "long") return longSize;
  if (size === "small") return sizes[3];
  return sizes[level];
}

export function Heading({ children, level = 2, size }: HeadingProps) {
  const Tag = `h${level}` as const;
  return <Tag className={sizeClasses(level, size)}>{children}</Tag>;
}
