// ClassMatch: the Classes page's "Which class is right for you?" rows
// (FLU-118, Kanami's sticky note on the mock-up). The heading is an h3. Four
// rows from the dictionary:
// - 3 rows that pair a goal with a class and link down to its section on
//   the same page (#bike-and-beats, #strength-and-tempo, #sculpt-and-pulse)
// - a 4th row for class packs ("Want all three? Mix them with a class
//   pack.") with "See prices", to Fitco's plans page in a new tab
// Class names are never translated.
// Fake text only (CONTRIBUTING.md).
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { fitcoPackagesUrl } from "@/lib/site";
import { ClassMatch } from "./ClassMatch";

const rows = [
  { goal: "TEST GOAL 1", name: "Bike & Beats" },
  { goal: "TEST GOAL 2", name: "Strength & Tempo" },
  { goal: "TEST GOAL 3", name: "Sculpt & Pulse" },
];
const pack = { text: "TEST PACK TEXT", link: "TEST SEE PRICES" };

function renderMatch() {
  render(<ClassMatch title="TEST WHICH CLASS" rows={rows} pack={pack} />);
}

function items() {
  return within(screen.getByRole("list")).getAllByRole("listitem");
}

describe("ClassMatch", () => {
  it("shows the 'Which class is right for you?' heading as an h3", () => {
    renderMatch();
    screen.getByRole("heading", { level: 3, name: "TEST WHICH CLASS" });
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  it("has 4 rows: one per class, then the class pack row", () => {
    renderMatch();
    const list = items();
    expect(list).toHaveLength(4);
    for (const [index, row] of rows.entries()) {
      expect(list[index].textContent).toContain(row.goal);
      expect(list[index].textContent).toContain(row.name);
    }
    expect(list[3].textContent).toContain("TEST PACK TEXT");
  });

  it("links each class row down to its section, on the same page", () => {
    renderMatch();
    const hrefs = items()
      .slice(0, 3)
      .map((item) => within(item).getByRole("link").getAttribute("href"));
    expect(hrefs).toEqual([
      "#bike-and-beats",
      "#strength-and-tempo",
      "#sculpt-and-pulse",
    ]);
  });

  it("links the class pack row's See prices to Fitco's plans, in a new tab", () => {
    renderMatch();
    const seePrices = within(items()[3]).getByRole("link", {
      name: "TEST SEE PRICES",
    });
    expect(seePrices.getAttribute("href")).toBe(fitcoPackagesUrl);
    expect(seePrices.getAttribute("target")).toBe("_blank");
    expect(seePrices.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("keeps the class names untranslated", () => {
    renderMatch();
    for (const row of rows) {
      expect(screen.getByText(row.name).getAttribute("translate")).toBe("no");
    }
  });
});
