// Settings for the Studio: the editing page where the owner logs in.
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { schemaTypes } from "./schemaTypes";
import { singleEntries, singleEntryActions, structure } from "./structure";

export default defineConfig({
  title: "Flux Studio",
  // These come from .env.local. The "!" tells TypeScript the values exist.
  projectId: process.env.SANITY_STUDIO_PROJECT_ID!,
  dataset: process.env.SANITY_STUDIO_DATASET!,
  // structureTool: the list of entries on the left and the form on the right.
  // structure.ts groups that list into one folder per section.
  plugins: [structureTool({ structure })],
  schema: { types: schemaTypes },
  document: {
    // Each section heading is a single entry, so hide them from the
    // "Create new" menu to stop a second one being made by accident.
    newDocumentOptions: (options) =>
      options.filter((option) => !singleEntries.includes(option.templateId)),
    // ...and remove Duplicate from their menu (structure.ts).
    actions: singleEntryActions,
  },
});
