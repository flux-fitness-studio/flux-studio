// next.config.ts: the /feral-flow shortcuts to the Wellness page (FLU-130).
// Checks the list Next.js reads; the real redirect (307) was checked in the
// browser.
import { describe, expect, it } from "vitest";
import nextConfig from "./next.config";

async function redirects() {
  return (await nextConfig.redirects?.()) ?? [];
}

describe("next.config redirects (FLU-130)", () => {
  it.each([
    ["/feral-flow", "/en/wellness"],
    ["/en/feral-flow", "/en/wellness"],
    ["/es/feral-flow", "/es/wellness"],
  ])("sends %s to %s", async (source, destination) => {
    expect(await redirects()).toContainEqual(
      expect.objectContaining({ source, destination }),
    );
  });

  // Temporary (307), so browsers don't remember them and the address can
  // change later.
  it("makes every shortcut temporary", async () => {
    const list = await redirects();
    expect(list).toHaveLength(3);
    for (const redirect of list) {
      expect(redirect.permanent, redirect.source).toBe(false);
    }
  });
});
