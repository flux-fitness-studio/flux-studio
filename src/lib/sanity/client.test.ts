import { afterEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@sanity/client";

// Fake Sanity's createClient, so the test can check the settings it gets.
vi.mock("@sanity/client", () => ({ createClient: vi.fn(() => ({})) }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("sanityClient", () => {
  it("connects to the project and dataset from .env.local", async () => {
    vi.stubEnv("SANITY_PROJECT_ID", "test-project");
    vi.stubEnv("SANITY_DATASET", "test-dataset");
    await import("./client");
    expect(createClient).toHaveBeenCalledWith(
      expect.objectContaining({
        projectId: "test-project",
        dataset: "test-dataset",
      }),
    );
  });

  // Drafts never show on the website, only what's published in the Studio.
  it("reads only published entries", async () => {
    await import("./client");
    expect(createClient).toHaveBeenCalledWith(
      expect.objectContaining({ perspective: "published" }),
    );
  });
});
