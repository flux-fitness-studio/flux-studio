import { describe, expect, it } from "vitest";
import { siteUrl } from "@/lib/site";
import robots from "./robots";

describe("robots", () => {
  it("lets every crawler in and points them to the sitemap", () => {
    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/" },
      sitemap: `${siteUrl}/sitemap.xml`,
    });
  });
});
