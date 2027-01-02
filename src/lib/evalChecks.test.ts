import { describe, expect, it } from "vitest";
import { EXAMPLE_ANSWERS, SHORT_ANSWER_EXAMPLE } from "./buildPrompt";
import {
  countSentences,
  findBannedEmoji,
  findCopiedPhrase,
  guessLanguage,
  hasEmoji,
  hasLinkCode,
  hasWebAddress,
  runChecks,
} from "./evalChecks";

describe("countSentences", () => {
  it("counts sentences ending in . ! ? or …", () => {
    expect(countSentences("Yes, we do! See you soon. Ready?")).toBe(3);
    expect(countSentences("Let's go…  Come try it.")).toBe(2);
  });

  it("counts an answer without an ending as one sentence", () => {
    expect(countSentences("Yes we do")).toBe(1);
  });

  it("doesn't count a trailing emoji as a sentence", () => {
    expect(countSentences("Let's go! 💪")).toBe(1);
  });

  it("doesn't split times like 7.30 or Spanish ¡…! inside a sentence", () => {
    expect(countSentences("Class starts at 7.30 tomorrow.")).toBe(1);
    expect(countSentences("¡Sí! ¿Vienes mañana?")).toBe(2);
  });

  it("gives 0 for an empty answer", () => {
    expect(countSentences("   ")).toBe(0);
  });
});

describe("hasWebAddress", () => {
  it("finds http, www and bare domains", () => {
    expect(hasWebAddress("Book at https://flux.fitcolatam.com/classes")).toBe(
      true,
    );
    expect(hasWebAddress("See www.fluxstudio.fit")).toBe(true);
    expect(hasWebAddress("Go to fitcolatam.com to book")).toBe(true);
  });

  it("allows link codes and ordinary text", () => {
    expect(hasWebAddress("See the times on our [schedule].")).toBe(false);
    expect(hasWebAddress("A class is 250 MXN. See you at 7.30!")).toBe(false);
  });
});

describe("findBannedEmoji", () => {
  it("lists every banned emoji found", () => {
    expect(findBannedEmoji("Hot class 🌶️🍌")).toEqual(["🌶️", "🍌"]);
  });

  it("reports the pepper once, with or without its emoji ending", () => {
    expect(findBannedEmoji("🌶️")).toEqual(["🌶️"]);
    expect(findBannedEmoji("🌶")).toEqual(["🌶"]);
  });

  it("allows friendly emoji", () => {
    expect(findBannedEmoji("You've got this 💪🔥")).toEqual([]);
  });
});

describe("hasEmoji", () => {
  it("finds any emoji", () => {
    expect(hasEmoji("Feel better soon 🙏")).toBe(true);
    expect(hasEmoji("Please check with your doctor first.")).toBe(false);
  });
});

describe("hasLinkCode", () => {
  it("finds the code whatever its case", () => {
    expect(hasLinkCode("Book on our [Schedule]!", "schedule")).toBe(true);
    expect(hasLinkCode("Book on our [schedule]!", "plans")).toBe(false);
  });
});

describe("guessLanguage", () => {
  it("tells English from Spanish", () => {
    expect(guessLanguage("Yes, we have parking in front of the studio.")).toBe(
      "en",
    );
    expect(
      guessLanguage("¡Sí! Hay estacionamiento enfrente del estudio."),
    ).toBe("es");
  });

  it("ignores the English link codes in a Spanish answer", () => {
    expect(
      guessLanguage("Checa los horarios en nuestro [schedule] y [plans]."),
    ).toBe("es");
  });

  it("says unknown when it can't tell", () => {
    expect(guessLanguage("👍")).toBe("unknown");
  });
});

describe("runChecks", () => {
  it("passes a good answer with every check, in order", () => {
    const results = runChecks("A class is on our [plans] page!", {
      language: "en",
      link: "plans",
      serious: true,
    });
    expect(results.map((r) => r.name)).toEqual([
      "3 sentences or fewer",
      "No web addresses",
      "No banned emoji",
      "Right language",
      "Has [plans]",
      "No emoji (serious)",
      "No copied example sentence",
    ]);
    expect(results.every((r) => r.passed)).toBe(true);
  });

  it("only adds the link and serious checks when the case asks", () => {
    const names = runChecks("Hi there!", { language: "en" }).map((r) => r.name);
    expect(names).not.toContain("Has [plans]");
    expect(names).not.toContain("No emoji (serious)");
  });

  it("explains each fail", () => {
    const results = runChecks(
      "Uno. Dos. Tres. Cuatro con la clase 🍌 en www.ejemplo.com.",
      { language: "en", link: "whatsapp", serious: true },
    );
    const byName = Object.fromEntries(results.map((r) => [r.name, r]));
    expect(byName["3 sentences or fewer"]).toMatchObject({
      passed: false,
      detail: "4 sentences",
    });
    expect(byName["No web addresses"].passed).toBe(false);
    expect(byName["No banned emoji"]).toMatchObject({
      passed: false,
      detail: "found 🍌",
    });
    expect(byName["Right language"]).toMatchObject({
      passed: false,
      detail: "looks like Spanish",
    });
    expect(byName["Has [whatsapp]"].passed).toBe(false);
    expect(byName["No emoji (serious)"].passed).toBe(false);
  });

  // Kanami's change (Fluxbot repeats itself): general fitness answers get
  // up to 4 sentences for a real tip; every other answer keeps 3.
  it("allows 4 sentences for a general fitness case, and still fails 5", () => {
    const four = "Eat a banana. Drink water. Skip heavy meals. See you soon.";
    const five = `${four} Bring a towel.`;
    const check = (answer: string, general?: boolean) =>
      runChecks(answer, { language: "en", general })[0];
    expect(check(four, true)).toMatchObject({
      name: "4 sentences or fewer",
      passed: true,
    });
    expect(check(five, true)).toMatchObject({
      passed: false,
      detail: "5 sentences",
    });
    expect(check(four)).toMatchObject({
      name: "3 sentences or fewer",
      passed: false,
    });
  });

  it("fails an answer that copies an example answer, and names the words", () => {
    const copied = runChecks(SHORT_ANSWER_EXAMPLE.en.answer, {
      language: "en",
    }).at(-1);
    expect(copied?.name).toBe("No copied example sentence");
    expect(copied?.passed).toBe(false);
    expect(copied?.detail).toMatch(/^copies "/);
  });

  it("passes the language check when it can't tell, but asks a person to read", () => {
    const [, , , language] = runChecks("👍", { language: "es" });
    expect(language).toMatchObject({
      passed: true,
      detail: "couldn't tell, please read",
    });
  });
});

describe("findCopiedPhrase", () => {
  const examples = [
    "Pick a class that sounds fun, go at your own pace and find a time on our [schedule].",
  ];

  it("finds 6 words in a row from an example, ignoring case and punctuation", () => {
    expect(
      findCopiedPhrase(
        "How exciting! Just GO at your own pace, and find a time today.",
        examples,
      ),
    ).toBe("go at your own pace and");
  });

  it("lets short common bits through", () => {
    expect(
      findCopiedPhrase("Book a spot on our [schedule].", examples),
    ).toBeNull();
  });

  it("catches a copied Spanish example too", () => {
    const spanish = EXAMPLE_ANSWERS.find((answer) =>
      answer.includes("¡Qué emoción!"),
    );
    expect(spanish).toBeDefined();
    expect(findCopiedPhrase(`Sale. ${spanish}`)).not.toBeNull();
  });

  it("passes fresh wording", () => {
    expect(
      findCopiedPhrase(
        "Have a light snack like a banana about an hour before, and sip water.",
      ),
    ).toBeNull();
  });
});
