// The Studio's left sidebar, grouped by landing-page section (in page order),
// so each section's heading sits in the same folder as its content:
//   Hero    → Top of the homepage (the words under the video, FLU-141)
//   About   → Section heading, Studio details (phone, address, hours)
//   Classes → Landing page: classes title and intro; Classes page: title and
//             intro; The 3 classes (each with a tab per place it shows:
//             landing page slideshow, Classes page card and section)
//   Coaches → Landing page: section heading; Coaches page: title and intro;
//             Coaches (each coach shows in both places)
//   FAQ     → Questions (its heading is fixed, in the dictionaries)
//   Footer  → Description
//   Privacy → Privacy notice (its own page, /en/privacy)
//   Policies → Studio policies (its own page, /en/policies)
//   Wellness → Wellness page (Feral Flow, its own page, /en/wellness)
//   Schedule → Weekly timetable (its own page, /en/schedule, FLU-145)
//   Pricing → Packs and prices (its own page, /en/pricing, FLU-144)
import type { DocumentActionsResolver } from "sanity";
import type { StructureBuilder, StructureResolver } from "sanity/structure";

// The forms that have only one entry: the hero, each section's heading, the
// studio details, the footer, the Privacy, Policies, Classes, Coaches,
// Wellness and Pricing pages, and the weekly schedule.
export const singleEntries = [
  "heroSection",
  "aboutSection",
  "studioDetails",
  "classesSection",
  "coachesSection",
  "footer",
  "privacyPage",
  "policiesPage",
  "classesPage",
  "coachesPage",
  "wellnessPage",
  "weeklySchedule",
  "pricingPage",
];

// The buttons in a document's menu. A section heading has no Duplicate, so a
// second copy can't be made (the sidebar would never open it).
export const singleEntryActions: DocumentActionsResolver = (
  actions,
  context,
) =>
  singleEntries.includes(context.schemaType)
    ? actions.filter((action) => action.action !== "duplicate")
    : actions;

// An item that always opens the same single entry (its id is its form's name).
function singleEntry(S: StructureBuilder, title: string, schemaType: string) {
  return S.listItem()
    .title(title)
    .child(S.document().schemaType(schemaType).documentId(schemaType));
}

// A "Section heading" item.
function sectionHeading(S: StructureBuilder, schemaType: string) {
  return singleEntry(S, "Section heading", schemaType);
}

// One folder in the sidebar.
function folder(
  S: StructureBuilder,
  title: string,
  items: ReturnType<StructureBuilder["listItem"]>[],
) {
  return S.listItem().title(title).child(S.list().title(title).items(items));
}

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      folder(S, "Hero", [singleEntry(S, "Top of the homepage", "heroSection")]),
      folder(S, "About", [
        sectionHeading(S, "aboutSection"),
        singleEntry(S, "Studio details", "studioDetails"),
      ]),
      folder(S, "Classes", [
        singleEntry(
          S,
          "Landing page: classes title and intro",
          "classesSection",
        ),
        singleEntry(S, "Classes page: title and intro", "classesPage"),
        // Each class once, with a tab for each place it shows (class.ts), so
        // there's only one way into a class.
        S.listItem()
          .title("The 3 classes")
          .child(
            S.documentTypeList("class")
              .title("Classes: each has a tab per page")
              .defaultOrdering([{ field: "order", direction: "asc" }]),
          ),
      ]),
      folder(S, "Coaches", [
        singleEntry(S, "Landing page: section heading", "coachesSection"),
        singleEntry(S, "Coaches page: title and intro", "coachesPage"),
        S.documentTypeListItem("coach").title("Coaches"),
      ]),
      folder(S, "FAQ", [S.documentTypeListItem("faq").title("Questions")]),
      folder(S, "Footer", [singleEntry(S, "Description", "footer")]),
      folder(S, "Privacy", [singleEntry(S, "Privacy notice", "privacyPage")]),
      folder(S, "Policies", [
        singleEntry(S, "Studio policies", "policiesPage"),
      ]),
      folder(S, "Wellness", [
        singleEntry(S, "Wellness page (Feral Flow)", "wellnessPage"),
      ]),
      folder(S, "Schedule", [
        singleEntry(S, "Weekly timetable", "weeklySchedule"),
      ]),
      folder(S, "Pricing", [singleEntry(S, "Packs and prices", "pricingPage")]),
    ]);
