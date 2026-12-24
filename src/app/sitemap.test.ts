import { describe, expect, it } from "vitest";
import { siteUrl } from "@/lib/site";
import sitemap from "./sitemap";

// Each page in both languages, each pointing to the other (hreflang).
function bothLanguages(path: string) {
  const languages = {
    en: `${siteUrl}/en${path}`,
    es: `${siteUrl}/es${path}`,
  };
  return [
    { url: `${siteUrl}/en${path}`, alternates: { languages } },
    { url: `${siteUrl}/es${path}`, alternates: { languages } },
  ];
}

describe("sitemap", () => {
  it("lists the home page in both languages, each pointing to the other", () => {
    expect(sitemap().slice(0, 2)).toEqual(bothLanguages(""));
  });

  // FLU-73: the Privacy and Policies pages have their text (Sanity, FLU-105).
  // FLU-118: the Classes page, /en/classes and /es/classes.
  it.each(["/privacy", "/policies", "/classes"])(
    "lists %s in both languages, each pointing to the other",
    (path) => {
      for (const entry of bothLanguages(path)) {
        expect(sitemap()).toContainEqual(entry);
      }
    },
  );

  it("lists only those pages: home, Privacy, Policies and Classes", () => {
    expect(sitemap()).toEqual([
      ...bothLanguages(""),
      ...bothLanguages("/privacy"),
      ...bothLanguages("/policies"),
      ...bothLanguages("/classes"),
    ]);
  });
});
