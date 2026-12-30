// The root layout: the frame around every page under /en and /es.
// [locale] in the folder name is a URL variable: /en → locale "en", /es → locale "es".
//
// To build:
// - Read `locale` from params and set it on <html lang="...">.
// - Any other language in the URL (e.g. /fr) should show "page not found".
// - Set the page title and description for search engines, in the right language.
// - Get the list of languages from src/lib/i18n.ts instead of typing it below.
//
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/03-layouts-and-pages.md
//
// Below is the smallest layout Next.js accepts. Replace it as you build.

import type { Viewport } from "next";
import { Cormorant_Garamond, DM_Serif_Display } from "next/font/google";
import "../globals.css";
import { ChatLauncher } from "@/components/layout/ChatLauncher";
import { Header } from "@/components/layout/Header";
import { notFound } from "next/navigation";
import { Footer } from "@/components/layout/Footer";
import { getDictionary } from "@/lib/i18n";
import { getCurrentYear } from "@/lib/year";
import { getFooter } from "@/lib/sanity/footer";
import { getWellnessPage } from "@/lib/sanity/wellnessPage";
import { getStudioDetails } from "@/lib/sanity/studioDetails";
import { whatsappUrlFor } from "@/lib/site";
import { Analytics } from "@vercel/analytics/next";

// Heading font. DM Serif Display only comes in one weight (400).
const headingFont = DM_Serif_Display({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-dm-serif-display",
});

// Body font: medium (500) for text, bold (700) for buttons.
const bodyFont = Cormorant_Garamond({
  weight: ["500", "700"],
  subsets: ["latin"],
  variable: "--font-cormorant-garamond",
});

// The <meta name="viewport"> tag. width and initialScale are Next.js's own
// defaults, written out so adding interactiveWidget can't drop them.
// interactiveWidget "resizes-content" (FLU-123): on Android Chrome, the
// keyboard shrinks the page instead of covering it, so the chat window's
// input stays above the keyboard. iOS ignores it; ChatWindow follows
// window.visualViewport there (useVisualViewport.ts).
// Docs: node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-viewport.md
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
};

// Tells Next.js which values [locale] can have, so it can build /en and /es.
// Required because [locale] is the top folder of every page.
export function generateStaticParams() {
  return [{ locale: "en" }, { locale: "es" }];
}

// Next.js requires the root layout to have <html> and <body>.

// params: the variable parts of the URL. For /es Next.js passes { locale: "es" }.
// It's a Promise (since Next.js 16), so the layout is async and awaits it.
type LocaleLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params; // "en" or "es", from the URL
  const dict = await getDictionary(locale); // the text for that language
  if (!dict) notFound(); // /fr → "page not found"
  // The year, the footer's description and the studio details (Sanity) at the
  // same time. The details give the chat its WhatsApp link (FLU-115).
  // The Wellness page too (FLU-130): the Header only links to it once it's
  // published (cached, so its page doesn't ask Sanity again).
  const [year, footer, studioDetails, wellness] = await Promise.all([
    getCurrentYear(),
    getFooter(locale),
    getStudioDetails(locale),
    getWellnessPage(locale),
  ]);

  return (
    // lang: tells browsers, screen readers and Google which language the page is in.
    <html
      lang={locale}
      className={`${headingFont.variable} ${bodyFont.variable}`}
    >
      <body>
        <Header
          locale={locale}
          classesLabel={dict.header.classes}
          coachesLabel={dict.header.coaches}
          scheduleLabel={dict.header.schedule}
          pricesLabel={dict.header.prices}
          wellnessLabel={wellness ? dict.header.wellness : undefined}
          joinLabel={dict.header.join}
          menuLabels={{
            open: dict.header.openMenu,
            close: dict.header.closeMenu,
          }}
        />
        {children}
        <Footer
          dict={dict.footer}
          locale={locale}
          year={year}
          description={footer?.description ?? null}
        />
        {/* The chat button, on every page. The chat window itself loads only
            when a visitor opens it (FLU-84). */}
        <ChatLauncher
          text={dict.chat}
          locale={locale}
          whatsappUrl={
            studioDetails ? whatsappUrlFor(studioDetails.phone) : null
          }
        />
        {/* Vercel Web Analytics (FLU-92): counts page views on every page.
            Cookie-free. Only sends data on the deployed site, not on localhost. */}
        <Analytics />
      </body>
    </html>
  );
}
