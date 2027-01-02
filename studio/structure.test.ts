import { describe, expect, it } from "vitest";
import type { DocumentActionComponent, DocumentActionsContext } from "sanity";
import { singleEntryActions } from "./structure";

// Fake buttons from a document's menu, named the way Sanity names them.
function fakeAction(name: string) {
  const action = (() => null) as unknown as DocumentActionComponent;
  action.action = name as DocumentActionComponent["action"];
  return action;
}

const allActions = ["publish", "duplicate", "delete"].map(fakeAction);

// The names of the buttons left for a form.
function actionsFor(schemaType: string) {
  const context = { schemaType } as DocumentActionsContext;
  return singleEntryActions(allActions, context).map((a) => a.action);
}

describe("document menu actions", () => {
  // A section heading (and the studio details, footer, Privacy, Policies and
  // Classes, Coaches, Wellness and Pricing pages, and the weekly schedule) has only one entry, so it can't be copied.
  it.each([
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
  ])("%s has no Duplicate but keeps the others", (schemaType) => {
    expect(actionsFor(schemaType)).toEqual(["publish", "delete"]);
  });

  it.each(["class", "coach", "faq"])("%s keeps Duplicate", (schemaType) => {
    expect(actionsFor(schemaType)).toEqual(["publish", "duplicate", "delete"]);
  });
});
