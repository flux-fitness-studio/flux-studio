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

// Show more: only the first 4 questions show at first.
const eightItems = Array.from({ length: 8 }, (_, i) => ({
  question: `TEST QUESTION ${i + 1}`,
  answer: `TEST ANSWER ${i + 1}`,
}));
const dict = {
  ...en.faq,
  showMore: "TEST SHOW MORE",
  showLess: "TEST SHOW LESS",
};

describe("Faq show more", () => {
  it("shows only the first 4 questions, keeping the rest in the HTML", () => {
    render(<Faq dict={dict} items={eightItems} />);
    // Hidden questions don't count as groups (screen readers skip them).
    expect(screen.getAllByRole("group")).toHaveLength(4);
    const fifth = screen.getByText("TEST QUESTION 5");
    expect(fifth.closest("[hidden]")).not.toBeNull();
    expect(screen.getByText("TEST QUESTION 4").closest("[hidden]")).toBeNull();
  });

  it("has a Show more button that controls the hidden questions", () => {
    render(<Faq dict={dict} items={eightItems} />);
    const button = screen.getByRole("button", { name: "TEST SHOW MORE" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    const controlled = document.getElementById(
      button.getAttribute("aria-controls") ?? "",
    );
    expect(controlled?.contains(screen.getByText("TEST QUESTION 5"))).toBe(
      true,
    );
  });

  it("shows every question when tapped, then hides them with Show less", () => {
    render(<Faq dict={dict} items={eightItems} />);
    fireEvent.click(screen.getByRole("button", { name: "TEST SHOW MORE" }));
    expect(screen.getAllByRole("group")).toHaveLength(8);
    const button = screen.getByRole("button", { name: "TEST SHOW LESS" });
    expect(button.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(button);
    expect(screen.getAllByRole("group")).toHaveLength(4);
    screen.getByRole("button", { name: "TEST SHOW MORE" });
  });

  it("has no button with 4 questions, and shows them all", () => {
    render(<Faq dict={dict} items={eightItems.slice(0, 4)} />);
    expect(screen.getAllByRole("group")).toHaveLength(4);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("has no button with no questions", () => {
    render(<Faq dict={dict} items={[]} />);
    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
