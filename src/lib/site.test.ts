import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { bookingLinks, bookingPaths, siteUrl, whatsappUrlFor } from "./site";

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

// Every "book" and "buy" target comes from site.ts, so Fitco's official
// widgets (Web Integrada) can replace one later by changing one place.
describe("bookingLinks", () => {
  it.each(["en", "es"])("gives the %s Schedule and Pricing pages", (locale) => {
    expect(bookingLinks(locale)).toEqual({
      schedule: `/${locale}/schedule`,
      pricing: `/${locale}/pricing`,
    });
  });

  it("builds them from bookingPaths", () => {
    expect(bookingPaths).toEqual({
      schedule: "/schedule",
      pricing: "/pricing",
    });
  });
});

// The site's own code files (no tests, no site.ts), with comments and import
// lines taken out, so only real code is checked.
function codeFiles(dir: string): { file: string; code: string }[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return codeFiles(path);
    if (!/\.tsx?$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name)) {
      return [];
    }
    if (path.endsWith(join("lib", "site.ts"))) return [];
    const code = readFileSync(path, "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "")
      .replace(/^import[\s\S]*?from\s+["'][^"']+["'];?$/gm, "");
    return [{ file: path, code }];
  });
}

describe("one place for booking targets", () => {
  const files = codeFiles(join(process.cwd(), "src"));

  it("writes no Fitco address outside site.ts", () => {
    const found = files
      .filter(({ code }) => /fitcolatam\.com|fitcoapp\.net/.test(code))
      .map(({ file }) => file);
    expect(found).toEqual([]);
  });

  it("writes no /schedule or /pricing path outside site.ts", () => {
    const found = files
      .filter(({ code }) => /["'`}]\/(schedule|pricing)["'`]/.test(code))
      .map(({ file }) => file);
    expect(found).toEqual([]);
  });
});
