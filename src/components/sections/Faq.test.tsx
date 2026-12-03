// TDD to-do list for Faq. Turn each it.todo into a real test, watch it fail,
// then write the code (see CONTRIBUTING → TDD).
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import { Faq } from "./Faq";

const items = [
  { question: "TEST QUESTION 1", answer: "TEST ANSWER 1" },
  { question: "TEST QUESTION 2", answer: "TEST ANSWER 2" },
];
describe("Faq", () => {
  it("shows the section title", () => {
    render(<Faq dict={{ ...en.faq, title: "TEST TITLE" }} items={items} />);
    screen.getByRole("heading", { level: 2, name: "TEST TITLE" });
  });
  it("shows every question", () => {
    render(<Faq dict={en.faq} items={items} />);
    screen.getByText("TEST QUESTION 1");
    screen.getByText("TEST QUESTION 2");
  });
  it("opens an answer when its question is tapped", () => {
    render(<Faq dict={en.faq} items={items} />);
    const question = screen.getByText("TEST QUESTION 1");
    const details = question.closest("details");
    expect(details?.open).toBe(false);

    fireEvent.click(question);
    expect(details?.open).toBe(true);
    screen.getByText("TEST ANSWER 1");
  });
});
