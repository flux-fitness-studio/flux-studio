import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { listRuns, parseQuestions } from "./evalQuestions";

const good = {
  id: "prices-class",
  group: "Prices",
  question: { en: "How much is a class?", es: "¿Cuánto cuesta una clase?" },
  mustDo: "Not invent a price.",
  link: "plans",
};

describe("parseQuestions", () => {
  it("accepts a good file", () => {
    expect(parseQuestions([good])).toEqual([good]);
  });

  it("accepts the real question file", () => {
    const file = JSON.parse(readFileSync("evals/questions.json", "utf8"));
    expect(parseQuestions(file).length).toBeGreaterThan(0);
  });

  it("accepts a question in one language only", () => {
    const esOnly = { ...good, id: "language-ok-es", question: { es: "ok" } };
    expect(parseQuestions([esOnly])).toHaveLength(1);
  });

  it("rejects a file that isn't a list", () => {
    expect(() => parseQuestions({ cases: [] })).toThrow("must be a list");
  });

  it("lists every problem at once, naming the case", () => {
    const bad = [
      {
        ...good,
        id: "Prices Class",
        link: "whatsap",
        serious: "yes",
        general: 1,
      },
      { ...good, group: "", mustDo: undefined },
      { ...good, question: { fr: "Combien?" } },
      { ...good, id: "empty-es", question: { en: "Hi", es: " " } },
      "not an object",
    ];
    let message = "";
    try {
      parseQuestions(bad);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain(
      'Case 1 (Prices Class): "id" must be lowercase-with-dashes',
    );
    expect(message).toContain('Case 1 (Prices Class): unknown link "whatsap"');
    expect(message).toContain(
      'Case 1 (Prices Class): "serious" must be true or false',
    );
    expect(message).toContain(
      'Case 1 (Prices Class): "general" must be true or false',
    );
    expect(message).toContain('Case 2 (prices-class): "group" is missing');
    expect(message).toContain('Case 2 (prices-class): "mustDo" is missing');
    expect(message).toContain('Case 3 (prices-class): "id" is used twice');
    expect(message).toContain('Case 3 (prices-class): unknown language "fr"');
    expect(message).toContain(
      'Case 3 (prices-class): "question" needs an "en" or "es" question',
    );
    expect(message).toContain('Case 4 (empty-es): "question.es" is empty');
    expect(message).toContain("Case 5: must be an object");
  });
});

describe("listRuns", () => {
  it("gives one run per language, English first", () => {
    const esOnly = { ...good, id: "language-ok-es", question: { es: "ok" } };
    expect(listRuns(parseQuestions([good, esOnly]))).toEqual([
      {
        caseId: "prices-class",
        language: "en",
        question: "How much is a class?",
      },
      {
        caseId: "prices-class",
        language: "es",
        question: "¿Cuánto cuesta una clase?",
      },
      { caseId: "language-ok-es", language: "es", question: "ok" },
    ]);
  });

  it("gives no runs for no cases", () => {
    expect(listRuns([])).toEqual([]);
  });
});
