import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import en from "@/dictionaries/en.json";
import es from "@/dictionaries/es.json";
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

  it("is a full-width row, not a pill button", () => {
    render(<Faq dict={dict} items={eightItems} />);
    const button = screen.getByRole("button", { name: "TEST SHOW MORE" });
    expect(button.getAttribute("type")).toBe("button");
    // Button's pill and outline would make it look like it goes somewhere.
    expect(button.className).not.toContain("rounded-full");
    expect(button.className).not.toContain("border-2");
    expect(button.className).toContain("w-full");
  });

  it("has a chevron that turns to point up when open", () => {
    render(<Faq dict={dict} items={eightItems} />);
    const button = screen.getByRole("button", { name: "TEST SHOW MORE" });
    const chevron = button.querySelector("svg");
    expect(chevron?.getAttribute("class")).not.toContain("rotate-180");

    fireEvent.click(button);
    expect(chevron?.getAttribute("class")).toContain("rotate-180");
  });

  it("has a white chevron in a solid black circle, unlike the questions' +", () => {
    render(<Faq dict={dict} items={eightItems} />);
    const button = screen.getByRole("button", { name: "TEST SHOW MORE" });
    const circle = button.querySelector("svg")?.parentElement;
    expect(circle?.className).toContain("bg-brand-black");
    expect(circle?.className).toContain("text-brand-white");
    // The same size as the questions' circles.
    expect(circle?.className).toContain("size-10");
    expect(circle?.className).toContain("md:size-11");
  });

  it("has a centered label in the site's button-label style", () => {
    render(<Faq dict={dict} items={eightItems} />);
    const button = screen.getByRole("button", { name: "TEST SHOW MORE" });
    expect(button.className).toContain("justify-center");
    const label = screen.getByText("TEST SHOW MORE");
    // Button's text classes (Button.tsx).
    for (const name of [
      "font-bold",
      "text-[15px]",
      "uppercase",
      "tracking-button",
    ]) {
      expect(label.className).toContain(name);
    }
  });

  it("uses the question wording from the dictionaries", () => {
    const { unmount } = render(<Faq dict={en.faq} items={eightItems} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Show more questions" }),
    );
    screen.getByRole("button", { name: "Show fewer questions" });
    unmount();

    render(<Faq dict={es.faq} items={eightItems} />);
    fireEvent.click(screen.getByRole("button", { name: "Ver más preguntas" }));
    screen.getByRole("button", { name: "Ver menos preguntas" });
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
