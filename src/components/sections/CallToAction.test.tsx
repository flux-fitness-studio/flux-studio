// TDD to-do list for CallToAction. Turn each it.todo into a real test, watch it fail,
// then write the code (see CONTRIBUTING → TDD).
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { CallToAction } from "./CallToAction";
import { fitcoScheduleUrl } from "@/lib/site";

describe("CallToAction", () => {
  it("shows the title", () => {
    render(<CallToAction dict={{ ...en.callToAction, title: "TEST TITLE" }} />);
    screen.getByRole("heading", { level: 2, name: "TEST TITLE" });
  });
  it("has a Book a class button linking to the Fitco schedule", () => {
    render(<CallToAction dict={{ ...en.callToAction, cta: "TEST BUTTON" }} />);
    const button = screen.getByRole("link", { name: "TEST BUTTON" });

    expect(button.getAttribute("href")).toBe(fitcoScheduleUrl);
  });
});
