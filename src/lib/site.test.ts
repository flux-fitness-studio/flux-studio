import { describe, expect, it } from "vitest";
import { siteUrl, whatsappUrlFor } from "./site";

// The other search-engine tests (seo, sitemap, robots) build their expected
// links from siteUrl itself, so they pass whatever it says. This test pins the
// real address, so a wrong domain fails here.
describe("siteUrl", () => {
  it("is the studio's real domain, with www and no slash at the end", () => {
    expect(siteUrl).toBe("https://www.fluxstudio.fit");
  });
});

// About's WhatsApp button and Fluxbot's [whatsapp] link both use this (FLU-115).
describe("whatsappUrlFor", () => {
  it("builds a wa.me link from the phone's digits only", () => {
    expect(whatsappUrlFor("+52 954 127 3792")).toBe(
      "https://wa.me/529541273792",
    );
  });
});
