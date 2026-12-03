// TDD to-do list for Header. Turn each it.todo into a real test, watch it fail,
// then write the code (see CONTRIBUTING → TDD).
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Header } from "./Header";

describe("Header", () => {
  it("shows the logo linking to the home page in the current language", () => {
    render(<Header locale="es" />);
    const logo = screen.getByRole("link", { name: "Flux Studio" });
    expect(logo.getAttribute("href")).toBe("/es");
  });
  it("shows the language toggle", () => {
    render(<Header locale="es" />);
    screen.getByRole("link", { name: "ES", current: "page" });
  });
});
