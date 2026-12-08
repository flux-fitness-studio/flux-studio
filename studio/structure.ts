// The Studio's left sidebar, grouped by landing-page section (in page order),
// so each section's heading sits in the same folder as its content:
//   About   → Section heading, Studio details (phone, address, hours)
//   Classes → Section heading, Classes
//   Coaches → Section heading, Coaches
//   FAQ     → Questions (its heading is fixed, in the dictionaries)
import type { DocumentActionsResolver } from "sanity";
import type { StructureBuilder, StructureResolver } from "sanity/structure";

// The forms that have only one entry: each section's heading, and the
// studio details.
export const singleEntries = [
  "aboutSection",
  "studioDetails",
  "classesSection",
  "coachesSection",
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

// A "Section heading" item that always opens the same single entry.
function sectionHeading(S: StructureBuilder, schemaType: string) {
  return S.listItem()
    .title("Section heading")
    .child(S.document().schemaType(schemaType).documentId(schemaType));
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
      folder(S, "About", [
        sectionHeading(S, "aboutSection"),
        S.listItem()
          .title("Studio details")
          .child(
            S.document()
              .schemaType("studioDetails")
              .documentId("studioDetails"),
          ),
      ]),
      folder(S, "Classes", [
        sectionHeading(S, "classesSection"),
        S.documentTypeListItem("class").title("Classes"),
      ]),
      folder(S, "Coaches", [
        sectionHeading(S, "coachesSection"),
        S.documentTypeListItem("coach").title("Coaches"),
      ]),
      folder(S, "FAQ", [S.documentTypeListItem("faq").title("Questions")]),
    ]);
