import { describe, expect, it } from "vitest";
import {
  countSentences,
  findBannedEmoji,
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

  it("passes the language check when it can't tell, but asks a person to read", () => {
    const [, , , language] = runChecks("👍", { language: "es" });
    expect(language).toMatchObject({
      passed: true,
      detail: "couldn't tell, please read",
    });
  });
});
