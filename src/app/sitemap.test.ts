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
  // FLU-127: the Coaches page, /en/coaches and /es/coaches (its content
  // published in Sanity, FLU-126).
  // FLU-130: the Wellness page (its content published in Sanity, FLU-129).
  it.each(["/privacy", "/policies", "/classes", "/coaches", "/wellness"])(
    "lists %s in both languages, each pointing to the other",
    (path) => {
      for (const entry of bothLanguages(path)) {
        expect(sitemap()).toContainEqual(entry);
      }
    },
  );

  it("lists only those pages: home, Privacy, Policies, Classes, Coaches and Wellness", () => {
    expect(sitemap()).toEqual([
      ...bothLanguages(""),
      ...bothLanguages("/privacy"),
      ...bothLanguages("/policies"),
      ...bothLanguages("/classes"),
      ...bothLanguages("/coaches"),
      ...bothLanguages("/wellness"),
    ]);
  });
});
