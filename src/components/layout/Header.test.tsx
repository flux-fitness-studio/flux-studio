import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Header } from "./Header";

describe("Header", () => {
  it("shows the logo linking to the home page in the current language", () => {
    render(<Header locale="es" />);
    const logo = screen.getByRole("link", { name: "Flux Fitness Studio" });
    expect(logo.getAttribute("href")).toBe("/es");
  });
  it("shows the language toggle", () => {
    render(<Header locale="es" />);
    screen.getByRole("link", { name: "ES", current: "page" });
  });
});
