// Settings for the Studio: the editing page where the owner logs in.
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { schemaTypes } from "./schemaTypes";

export default defineConfig({
  title: "Flux Studio",
  // These come from .env.local. The "!" tells TypeScript the values exist.
  projectId: process.env.SANITY_STUDIO_PROJECT_ID!,
  dataset: process.env.SANITY_STUDIO_DATASET!,
  // structureTool: the list of entries on the left and the form on the right.
  plugins: [structureTool()],
  schema: { types: schemaTypes },
});
