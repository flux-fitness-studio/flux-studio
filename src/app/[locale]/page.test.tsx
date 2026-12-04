import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import es from "@/dictionaries/es.json";
import { getFaq } from "@/lib/sanity/faq";
import HomePage from "./page";

// Fake getFaq, so the test never calls the real Sanity database.
vi.mock("@/lib/sanity/faq", () => ({
  getFaq: vi.fn(async () => [
    { question: "TEST QUESTION", answer: "TEST ANSWER" },
  ]),
}));
// jsdom (the fake browser the tests use) can't play videos, and the Video has
// its own tests (Video.test.tsx), so here it's a stand-in that shows nothing.
vi.mock("@/components/sections/Video", () => ({ Video: () => null }));

// The page is an async Server Component: call it like a function with the
// URL's params, then render what it returns.
async function renderPage(locale: string) {
  render(await HomePage({ params: Promise.resolve({ locale }) }));
}

describe("HomePage", () => {
  it("shows the FAQ from Sanity, in the page's language", async () => {
    await renderPage("es");
    expect(getFaq).toHaveBeenCalledWith("es");
    screen.getByText("TEST QUESTION");
  });

  it("gives the FAQ its title from the dictionary", async () => {
    await renderPage("es");
    screen.getByRole("heading", { level: 2, name: es.faq.title });
  });
});
