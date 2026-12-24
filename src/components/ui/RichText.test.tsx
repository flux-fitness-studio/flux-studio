// RichText: shows rich text from Sanity (Portable Text) with the site's
// styles. The Studio's editor (studio/schemaTypes/pageText.ts) offers only
// paragraphs, subheadings, bullet lists, bold and links, so that's what these
// tests cover.
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { RichText } from "./RichText";

// Small helpers that build Portable Text the way Sanity sends it.
let key = 0;
function span(text: string, marks: string[] = []) {
  return { _type: "span", _key: `s${key++}`, text, marks };
}
function block(
  children: ReturnType<typeof span>[],
  extra: Record<string, unknown> = {},
) {
  return {
    _type: "block",
    _key: `b${key++}`,
    style: "normal",
    markDefs: [],
    children,
    ...extra,
  };
}

describe("RichText", () => {
  it("shows a paragraph as a <p>", () => {
    render(<RichText value={[block([span("TEST PARAGRAPH")])]} />);
    expect(screen.getByText("TEST PARAGRAPH").tagName).toBe("P");
  });

  // The page title is the h1, so a subheading is an h2, with Heading's look,
  // at the small size so it doesn't compete with the title.
  it("shows a subheading as a small h2 (Heading)", () => {
    render(
      <RichText value={[block([span("TEST SUBHEADING")], { style: "h2" })]} />,
    );
    const heading = screen.getByRole("heading", {
      level: 2,
      name: "TEST SUBHEADING",
    });
    expect(heading.classList.contains("font-heading")).toBe(true);
    expect(heading.classList.contains("md:text-heading-3-lg")).toBe(true);
    expect(heading.classList.contains("md:text-heading-2-lg")).toBe(false);
  });

  it("shows bullet points as a bulleted list", () => {
    render(
      <RichText
        value={[
          block([span("TEST ITEM 1")], { listItem: "bullet", level: 1 }),
          block([span("TEST ITEM 2")], { listItem: "bullet", level: 1 }),
        ]}
      />,
    );
    const list = screen.getByRole("list");
    expect(list.tagName).toBe("UL");
    expect(list.classList.contains("list-disc")).toBe(true);
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "TEST ITEM 1",
      "TEST ITEM 2",
    ]);
  });

  it("shows bold text as <strong>", () => {
    render(
      <RichText
        value={[block([span("TEST "), span("TEST BOLD", ["strong"])])]}
      />,
    );
    const bold = screen.getByText("TEST BOLD");
    expect(bold.tagName).toBe("STRONG");
    expect(bold.classList.contains("font-bold")).toBe(true);
  });

  // Links to other websites open in a new tab (like Button's); email links
  // open the visitor's email app, in place.
  describe("links", () => {
    function linkBlock(href: string) {
      return block([span("TEST LINK", ["l1"])], {
        markDefs: [{ _type: "link", _key: "l1", href }],
      });
    }

    it("opens a web address in a new tab, underlined", () => {
      render(<RichText value={[linkBlock("https://example.com/terms")]} />);
      const link = screen.getByRole("link", { name: "TEST LINK" });
      expect(link.getAttribute("href")).toBe("https://example.com/terms");
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
      expect(link.classList.contains("underline")).toBe(true);
    });

    it("opens an email address in place", () => {
      render(<RichText value={[linkBlock("mailto:team@example.com")]} />);
      const link = screen.getByRole("link", { name: "TEST LINK" });
      expect(link.getAttribute("href")).toBe("mailto:team@example.com");
      expect(link.getAttribute("target")).toBeNull();
    });

    // The Studio only accepts http, https and mailto, but text can reach
    // Sanity without the Studio (its API). Anything else shows as plain text,
    // so a "javascript:" address can never run.
    it("shows any other address as plain text, not a link", () => {
      render(<RichText value={[linkBlock("javascript:alert(1)")]} />);
      expect(screen.queryByRole("link")).toBeNull();
      screen.getByText("TEST LINK");
    });
  });

  it("uses classes only: no inline styles", () => {
    const { container } = render(
      <RichText
        value={[
          block([span("TEST")], { style: "h2" }),
          block([span("TEST")]),
          block([span("TEST")], { listItem: "bullet", level: 1 }),
        ]}
      />,
    );
    expect(container.querySelector("[style]")).toBeNull();
  });
});
