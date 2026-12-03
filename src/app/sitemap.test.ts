import { describe, expect, it } from "vitest";
import { siteUrl } from "@/lib/site";
import sitemap from "./sitemap";

describe("sitemap", () => {
  it("lists the home page in both languages, each pointing to the other", () => {
    const languages = { en: `${siteUrl}/en`, es: `${siteUrl}/es` };
    expect(sitemap()).toEqual([
      { url: `${siteUrl}/en`, alternates: { languages } },
      { url: `${siteUrl}/es`, alternates: { languages } },
    ]);
  });
});
