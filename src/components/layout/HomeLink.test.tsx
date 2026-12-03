import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { HomeLink } from "./HomeLink";

// usePathname tells the link which page the visitor is on. Tests pick the page.
let currentPath = "/en";
vi.mock("next/navigation", () => ({ usePathname: () => currentPath }));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("HomeLink", () => {
  it("links to the home page", () => {
    render(<HomeLink href="/en">Flux</HomeLink>);
    const link = screen.getByRole("link", { name: "Flux" });
    expect(link.getAttribute("href")).toBe("/en");
  });

  it("scrolls back to the top when the visitor is already on the home page", () => {
    currentPath = "/en";
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<HomeLink href="/en">Flux</HomeLink>);
    fireEvent.click(screen.getByRole("link", { name: "Flux" }));
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
  });

  it("doesn't scroll on other pages, so the link takes the visitor home", () => {
    currentPath = "/en/policies";
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<HomeLink href="/en">Flux</HomeLink>);
    const link = screen.getByRole("link", { name: "Flux" });
    // Stop the click from navigating (jsdom can't), but let HomeLink see it first.
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
