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

async function loadLandscapePhotoUrl() {
  const { landscapePhotoUrl } = await import("./image");
  return landscapePhotoUrl;
}

async function loadSharePhotoUrl() {
  const { sharePhotoUrl } = await import("./image");
  return sharePhotoUrl;
}

async function loadPortraitPhotoUrl() {
  const { portraitPhotoUrl } = await import("./image");
  return portraitPhotoUrl;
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

// The Classes page's photos (FLU-118): its cards and sections are 4:5 boxes.
// A 4:5 photo fills them exactly, so object-cover has nothing left to trim
// and the cut stays where Sanity made it, around the marked spot.
describe("portraitPhotoUrl", () => {
  it("links to the photo on Sanity's image server, in our project", async () => {
    const portraitPhotoUrl = await loadPortraitPhotoUrl();
    expect(portraitPhotoUrl(tallPhoto)).toContain(
      "https://cdn.sanity.io/images/test-project/test-dataset/abc123-1000x2000.jpg",
    );
  });

  it("asks for a 1200 × 1500 photo (4:5)", async () => {
    const portraitPhotoUrl = await loadPortraitPhotoUrl();
    const url = new URL(portraitPhotoUrl(tallPhoto));
    expect(url.searchParams.get("w")).toBe("1200");
    expect(url.searchParams.get("h")).toBe("1500");
  });

  // The 4:5 cut is the photo's full width (1000 × 1250). Centred on the
  // marked spot (at 1500) it would start at 875 and run past the bottom
  // (2125 > 2000), so it moves up to end at the bottom: it starts at 750.
  it("cuts the 4:5 shape around the marked spot", async () => {
    const portraitPhotoUrl = await loadPortraitPhotoUrl();
    const url = new URL(portraitPhotoUrl(tallPhoto));
    expect(url.searchParams.get("rect")).toBe("0,750,1000,1250");
  });

  // auto=format: browsers that support smaller formats (like WebP) get them.
  it("lets Sanity pick the smallest file format", async () => {
    const portraitPhotoUrl = await loadPortraitPhotoUrl();
    const url = new URL(portraitPhotoUrl(tallPhoto));
    expect(url.searchParams.get("auto")).toBe("format");
  });
});

// The coach pop-up's photo on phones (FLU-127): a 4:3 box above the text.
// Like portraitPhotoUrl, a 4:3 photo fills it exactly, so nothing is trimmed
// again and the cut stays around the marked spot (the coach's face).
describe("landscapePhotoUrl", () => {
  it("links to the photo on Sanity's image server, in our project", async () => {
    const landscapePhotoUrl = await loadLandscapePhotoUrl();
    expect(landscapePhotoUrl(tallPhoto)).toContain(
      "https://cdn.sanity.io/images/test-project/test-dataset/abc123-1000x2000.jpg",
    );
  });

  it("asks for a 1200 × 900 photo (4:3)", async () => {
    const landscapePhotoUrl = await loadLandscapePhotoUrl();
    const url = new URL(landscapePhotoUrl(tallPhoto));
    expect(url.searchParams.get("w")).toBe("1200");
    expect(url.searchParams.get("h")).toBe("900");
  });

  // The 4:3 cut is the photo's full width (1000 × 750). Centred on the
  // marked spot (at 1500), it runs from 1125 to 1875, inside the photo.
  it("cuts the 4:3 shape around the marked spot", async () => {
    const landscapePhotoUrl = await loadLandscapePhotoUrl();
    const url = new URL(landscapePhotoUrl(tallPhoto));
    expect(url.searchParams.get("rect")).toBe("0,1125,1000,750");
  });

  it("lets Sanity pick the smallest file format", async () => {
    const landscapePhotoUrl = await loadLandscapePhotoUrl();
    const url = new URL(landscapePhotoUrl(tallPhoto));
    expect(url.searchParams.get("auto")).toBe("format");
  });
});

// The picture shown when someone shares a page's link (FLU-137).
describe("sharePhotoUrl", () => {
  it("asks for 1200 × 630, the size link previews use", async () => {
    const sharePhotoUrl = await loadSharePhotoUrl();
    const url = new URL(sharePhotoUrl(tallPhoto));
    expect(url.searchParams.get("w")).toBe("1200");
    expect(url.searchParams.get("h")).toBe("630");
  });

  // 1000 wide, so 525 high (1200 × 630 scaled down), moved down so the
  // marked spot (at 1500) is in its middle: it starts 1238 from the top.
  it("cuts it around the marked spot", async () => {
    const sharePhotoUrl = await loadSharePhotoUrl();
    const url = new URL(sharePhotoUrl(tallPhoto));
    expect(url.searchParams.get("rect")).toBe("0,1238,1000,525");
  });

  // Always a JPEG: WhatsApp and Facebook don't all show WebP previews.
  it("is always a JPEG, never a format picked per browser", async () => {
    const sharePhotoUrl = await loadSharePhotoUrl();
    const url = new URL(sharePhotoUrl(tallPhoto));
    expect(url.searchParams.get("fm")).toBe("jpg");
    expect(url.searchParams.get("auto")).toBeNull();
  });
});
