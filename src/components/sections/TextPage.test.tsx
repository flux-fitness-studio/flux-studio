// TextPage: the shared look of the site's text pages (Privacy and Policies,
// FLU-73): the title, the text from Sanity and when it was last updated,
// laid out like the landing page's sections.
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TextPage } from "./TextPage";

const body = [
  {
    _type: "block",
    _key: "b1",
    style: "normal",
    markDefs: [],
    children: [{ _type: "span", _key: "s1", text: "TEST BODY", marks: [] }],
  },
];

function renderTextPage(locale: "en" | "es") {
  return render(
    <TextPage
      locale={locale}
      title="TEST TITLE"
      body={body}
      lastUpdated="2026-12-17"
      lastUpdatedLabel="TEST LAST UPDATED"
    />,
  );
}

describe("TextPage", () => {
  // Like the landing page: Section and Heading. The fixed Header is 64px tall
  // on phones and 80px on desktop, more than Section's own top spacing on
  // phones (48px), so the page starts below it.
  it("shows the title as the only h1 (Heading), in a Section below the fixed Header", () => {
    renderTextPage("en");
    const title = screen.getByRole("heading", { level: 1, name: "TEST TITLE" });
    expect(title.classList.contains("font-heading")).toBe(true);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    const section = title.closest("section");
    expect(section?.classList.contains("py-section")).toBe(true);

    const main = title.closest("main");
    expect(main?.classList.contains("pt-16")).toBe(true);
    expect(main?.classList.contains("md:pt-20")).toBe(true);
  });

  it("keeps the text to a comfortable reading width", () => {
    renderTextPage("en");
    const column = screen
      .getByRole("heading", { level: 1 })
      .closest(".max-w-2xl");
    expect(column).not.toBeNull();
    expect(column?.contains(screen.getByText("TEST BODY"))).toBe(true);
  });

  it("shows the text from Sanity after the title", () => {
    renderTextPage("en");
    const title = screen.getByRole("heading", { level: 1 });
    const text = screen.getByText("TEST BODY");
    expect(
      title.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  // The date is written the way each language writes dates (British English
  // and Mexican Spanish, docs/DECISIONS.md), on the day Sanity says, whatever
  // the server's time zone.
  it.each([
    ["en", "17 December 2026"],
    ["es", "17 de diciembre de 2026"],
  ] as const)(
    "shows when it was last updated, written in %s",
    (locale, written) => {
      renderTextPage(locale);
      const date = screen.getByText(written);
      expect(date.tagName).toBe("TIME");
      expect(date.getAttribute("dateTime")).toBe("2026-12-17");
      expect(date.parentElement?.textContent).toBe(
        `TEST LAST UPDATED: ${written}`,
      );
    },
  );
});
