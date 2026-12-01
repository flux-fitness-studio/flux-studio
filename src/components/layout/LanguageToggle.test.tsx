import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { LanguageToggle } from "./LanguageToggle";

describe("LanguageToggle", () => {
  it("shows EN and ES, linking to /en and /es", () => {
    render(<LanguageToggle locale="en" />);
    const en = screen.getByRole("link", { name: "EN" });
    const es = screen.getByRole("link", { name: "ES" });
    expect(en.getAttribute("href")).toBe("/en");
    expect(es.getAttribute("href")).toBe("/es");
  });
  it.todo("marks the current language with aria-current");
});
