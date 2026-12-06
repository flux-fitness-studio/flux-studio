import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A tall photo (1000 wide, 2000 high) whose marked spot (hotspot) is low down,
// at 75% of the height.
const tallPhoto = {
  asset: { _ref: "image-abc123-1000x2000-jpg" },
  hotspot: { x: 0.5, y: 0.75, width: 0.2, height: 0.2 },
};

// Load image.ts fresh with fake project settings, the way client.test.ts does.
async function loadSquarePhotoUrl() {
  const { squarePhotoUrl } = await import("./image");
  return squarePhotoUrl;
}

beforeEach(() => {
  vi.stubEnv("SANITY_PROJECT_ID", "test-project");
  vi.stubEnv("SANITY_DATASET", "test-dataset");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("squarePhotoUrl", () => {
  it("links to the photo on Sanity's image server, in our project", async () => {
    const squarePhotoUrl = await loadSquarePhotoUrl();
    expect(squarePhotoUrl(tallPhoto)).toContain(
      "https://cdn.sanity.io/images/test-project/test-dataset/abc123-1000x2000.jpg",
    );
  });

  it("asks for a 1200 × 1200 square", async () => {
    const squarePhotoUrl = await loadSquarePhotoUrl();
    const url = new URL(squarePhotoUrl(tallPhoto));
    expect(url.searchParams.get("w")).toBe("1200");
    expect(url.searchParams.get("h")).toBe("1200");
  });

  // The square is the photo's full width (1000 × 1000), moved down so the
  // marked spot (at 1500) is in its middle: it starts 1000 from the top.
  it("cuts the square around the marked spot", async () => {
    const squarePhotoUrl = await loadSquarePhotoUrl();
    const url = new URL(squarePhotoUrl(tallPhoto));
    expect(url.searchParams.get("rect")).toBe("0,1000,1000,1000");
  });

  // auto=format: browsers that support smaller formats (like WebP) get them.
  it("lets Sanity pick the smallest file format", async () => {
    const squarePhotoUrl = await loadSquarePhotoUrl();
    const url = new URL(squarePhotoUrl(tallPhoto));
    expect(url.searchParams.get("auto")).toBe("format");
  });
});
