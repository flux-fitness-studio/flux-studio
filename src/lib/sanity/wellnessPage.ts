// getWellnessPage: the Wellness page's content from Sanity (FLU-130), in one
// language: the wellnessPage entry (fields in FLU-129,
// studio/schemaTypes/wellnessPage.ts). The page (/en/wellness) and the
// Header's Wellness link both use it.
// - The hero (heading, intro, photo), the Feral Flow strip's quote, the
//   treatments, the closing heading and line, the booking and contact links,
//   and the Google title and description
// - Photos come as 4:5 links (portraitPhotoUrl), the page's arch-top shape,
//   cut around the hotspot. The hero photo also comes as 1200 × 630
//   (shareImage, sharePhotoUrl): the picture when the link is shared (FLU-137)
// - WhatsApp numbers come as wa.me links (whatsappUrlFor, site.ts)
// - Returns null until the entry is published and filled in this language,
//   so the page is "not found" and the Header has no Wellness link, instead
//   of anything leading to an empty page. Text is never filled in from the
//   other language (the page stays in one language).
// - A treatment that isn't fully filled in is left out. So is one whose
//   partner has no name, label or WhatsApp: its buttons must go to the
//   partner, never to Feral Flow by mistake. A partner's quote and credit are
//   optional.
// Tests: wellnessPage.test.ts
// Docs: node_modules/next/dist/docs/01-app/01-getting-started/09-revalidating.md
import { cacheLife } from "next/cache";
import { whatsappUrlFor } from "@/lib/site";
import { sanityClient } from "./client";
import { portraitPhotoUrl, sharePhotoUrl, type SanityPhoto } from "./image";

export type WellnessPageContent = {
  title: string;
  intro: string;
  heroPhoto: WellnessPhoto;
  // The hero photo at 1200 × 630, for shared links (FLU-137).
  shareImage: WellnessPhoto;
  // The Feral Flow strip's quote.
  quote: string;
  treatments: Treatment[];
  closingTitle: string;
  closingText: string;
  // Every "Book…" button (Fresha).
  freshaUrl: string;
  // Feral Flow's WhatsApp, as a wa.me link. (Her Instagram, in the Studio
  // too, isn't on the page, so it isn't asked for.)
  whatsappUrl: string;
  // The browser tab and Google results.
  seoTitle: string;
  seoDescription: string;
};

export type WellnessPhoto = { src: string; alt: string };

// One treatment section, in one language.
export type Treatment = {
  // Sanity's own key for the list item: unique, for React's key.
  key: string;
  // The English heading, in both languages: the page picks the treatment's
  // Book button label with it ("Book a facial").
  englishTitle: string;
  title: string;
  text: string;
  photo: WellnessPhoto;
  // Someone else's treatment (Synergy Nutrition): their label, quote and
  // contacts instead of Feral Flow's Book button.
  partner?: Partner;
};

export type Partner = {
  // Not translated, like "Synergy Nutrition".
  name: string;
  // The small line above the heading.
  label: string;
  quote?: string;
  // Under the quote, like "Shawna Barker, BSc., R.H.N.". Not translated.
  credit?: string;
  whatsappUrl: string;
  instagramUrl?: string;
};

// The question to Sanity, in GROQ: the one Wellness page entry, or null if
// it isn't published. Photos keep their hotspot and crop, for image.ts.
const wellnessPageQuery = `*[_id == "wellnessPage"][0] {
  titleEn, titleEs, introEn, introEs,
  heroPhoto { asset, hotspot, crop, altEn, altEs },
  quoteEn, quoteEs,
  sections[] {
    _key, titleEn, titleEs, textEn, textEs,
    photo { asset, hotspot, crop, altEn, altEs },
    partner {
      name, labelEn, labelEs, quoteEn, quoteEs, credit, whatsapp, instagramUrl
    }
  },
  closingTitleEn, closingTitleEs, closingTextEn, closingTextEs,
  freshaUrl, whatsapp,
  seoTitleEn, seoTitleEs, seoDescriptionEn, seoDescriptionEs
}`;

type Text = string | null | undefined;
type SanityWellnessPhoto =
  (SanityPhoto & { altEn?: Text; altEs?: Text }) | null | undefined;

type WellnessPageAnswer = {
  titleEn?: Text;
  titleEs?: Text;
  introEn?: Text;
  introEs?: Text;
  heroPhoto?: SanityWellnessPhoto;
  quoteEn?: Text;
  quoteEs?: Text;
  sections?:
    | {
        _key: string;
        titleEn?: Text;
        titleEs?: Text;
        textEn?: Text;
        textEs?: Text;
        photo?: SanityWellnessPhoto;
        partner?: {
          name?: Text;
          labelEn?: Text;
          labelEs?: Text;
          quoteEn?: Text;
          quoteEs?: Text;
          credit?: Text;
          whatsapp?: Text;
          instagramUrl?: Text;
        } | null;
      }[]
    | null;
  closingTitleEn?: Text;
  closingTitleEs?: Text;
  closingTextEn?: Text;
  closingTextEs?: Text;
  freshaUrl?: Text;
  whatsapp?: Text;
  seoTitleEn?: Text;
  seoTitleEs?: Text;
  seoDescriptionEn?: Text;
  seoDescriptionEs?: Text;
} | null;

// Text that isn't empty or only spaces.
function filled(value: Text): value is string {
  return typeof value === "string" && value.trim() !== "";
}

// The photo's 4:5 link and alt text in this language, or null if either is
// missing.
function photoFor(
  photo: SanityWellnessPhoto,
  spanish: boolean,
): WellnessPhoto | null {
  const alt = spanish ? photo?.altEs : photo?.altEn;
  if (!photo?.asset || !filled(alt)) return null;
  return { src: portraitPhotoUrl(photo), alt };
}

export async function getWellnessPage(
  locale: string,
): Promise<WellnessPageContent | null> {
  // Saved and reused like getFaq: see the comment there (faq.ts).
  "use cache";
  cacheLife("minutes");

  const page = await sanityClient.fetch<WellnessPageAnswer>(wellnessPageQuery);
  if (!page) return null;
  const spanish = locale === "es";
  const pick = (en: Text, es: Text) => (spanish ? es : en);

  const title = pick(page.titleEn, page.titleEs);
  const intro = pick(page.introEn, page.introEs);
  const quote = pick(page.quoteEn, page.quoteEs);
  const closingTitle = pick(page.closingTitleEn, page.closingTitleEs);
  const closingText = pick(page.closingTextEn, page.closingTextEs);
  const seoTitle = pick(page.seoTitleEn, page.seoTitleEs);
  const seoDescription = pick(page.seoDescriptionEn, page.seoDescriptionEs);
  const heroPhoto = photoFor(page.heroPhoto, spanish);
  if (
    !filled(title) ||
    !filled(intro) ||
    !filled(quote) ||
    !filled(closingTitle) ||
    !filled(closingText) ||
    !filled(seoTitle) ||
    !filled(seoDescription) ||
    !filled(page.freshaUrl) ||
    !filled(page.whatsapp) ||
    !heroPhoto
  ) {
    return null;
  }

  const treatments: Treatment[] = [];
  for (const section of page.sections ?? []) {
    const sectionTitle = pick(section.titleEn, section.titleEs);
    const text = pick(section.textEn, section.textEs);
    const photo = photoFor(section.photo, spanish);
    if (
      !filled(section.titleEn) ||
      !filled(sectionTitle) ||
      !filled(text) ||
      !photo
    ) {
      continue;
    }
    let partner: Partner | undefined;
    if (section.partner) {
      const { name, whatsapp, credit, instagramUrl } = section.partner;
      const label = pick(section.partner.labelEn, section.partner.labelEs);
      const partnerQuote = pick(
        section.partner.quoteEn,
        section.partner.quoteEs,
      );
      // Its buttons would have nowhere to go: leave the treatment out.
      if (!filled(name) || !filled(label) || !filled(whatsapp)) continue;
      partner = {
        name,
        label,
        whatsappUrl: whatsappUrlFor(whatsapp),
        ...(filled(partnerQuote) ? { quote: partnerQuote } : {}),
        ...(filled(credit) ? { credit } : {}),
        ...(filled(instagramUrl) ? { instagramUrl } : {}),
      };
    }
    treatments.push({
      key: section._key,
      englishTitle: section.titleEn,
      title: sectionTitle,
      text,
      photo,
      ...(partner ? { partner } : {}),
    });
  }
  // No treatment ready yet: nothing worth a page.
  if (treatments.length === 0) return null;

  return {
    title,
    intro,
    heroPhoto,
    // Checked above: heroPhoto has a file and alt text.
    shareImage: {
      src: sharePhotoUrl(page.heroPhoto!),
      alt: heroPhoto.alt,
    },
    quote,
    treatments,
    closingTitle,
    closingText,
    freshaUrl: page.freshaUrl,
    whatsappUrl: whatsappUrlFor(page.whatsapp),
    seoTitle,
    seoDescription,
  };
}
