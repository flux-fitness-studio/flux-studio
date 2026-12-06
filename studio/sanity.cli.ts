// Settings for the sanity commands (sanity dev, sanity deploy).
// The values come from .env.local.
import { defineCliConfig } from "sanity/cli";

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID,
    dataset: process.env.SANITY_STUDIO_DATASET,
  },
  // Where `npm run deploy` puts the Studio: flux-fitness-studio.sanity.studio
  studioHost: "flux-fitness-studio",
  deployment: {
    // Which deployed Studio to update, so deploy doesn't ask each time.
    appId: process.env.SANITY_STUDIO_APP_ID,
  },
});
