// TDD to-do list for Hero. Turn each it.todo into a real test, watch it fail,
// then write the code (see CONTRIBUTING → TDD).
import { describe, it } from "vitest";
import { render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { Hero } from "./Hero";

describe("Hero", () => {
  it("shows the motto as the page's main heading (h1)", () => {
    render(<Hero dict={en.hero} />);
    screen.getByRole("heading", { level: 1, name: en.hero.motto });
  });
  it.todo("shows the tagline");
  it.todo("has a Book a class button linking to the Fitco schedule");
});
