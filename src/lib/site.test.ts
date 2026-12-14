import { describe, expect, it } from "vitest";
import { siteUrl } from "./site";

// The other search-engine tests (seo, sitemap, robots) build their expected
// links from siteUrl itself, so they pass whatever it says. This test pins the
// real address, so a wrong domain fails here.
describe("siteUrl", () => {
  it("is the studio's real domain, with www and no slash at the end", () => {
    expect(siteUrl).toBe("https://www.fluxstudio.fit");
  });
});
