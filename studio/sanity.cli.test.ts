import { afterEach, describe, expect, it, vi } from "vitest";

// Loads sanity.cli.ts fresh, so it reads the env variables set in each test.
async function loadCliConfig() {
  vi.resetModules();
  return (await import("./sanity.cli")).default;
}

describe("deploy settings", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // So `npm run deploy` doesn't ask for the address every time.
  it("deploys to flux-fitness-studio.sanity.studio", async () => {
    const config = await loadCliConfig();
    expect(config.studioHost).toBe("flux-fitness-studio");
  });

  // The app ID comes from .env.local, so it stays out of the repo.
  it("reads the app ID from SANITY_STUDIO_APP_ID", async () => {
    vi.stubEnv("SANITY_STUDIO_APP_ID", "test-app-id");
    const config = await loadCliConfig();
    expect(config.deployment?.appId).toBe("test-app-id");
  });
});
