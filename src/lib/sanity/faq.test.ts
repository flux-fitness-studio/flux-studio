import { beforeEach, describe, expect, it, vi } from "vitest";
import { cacheLife } from "next/cache";
import { sanityClient } from "./client";
import { getFaq } from "./faq";

// Fake the connection, so the tests never call the real Sanity database.
vi.mock("./client", () => ({ sanityClient: { fetch: vi.fn() } }));
// Fake Next.js's cache timer, so the tests can check which one getFaq picks.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

const fetchFromSanity = vi.mocked(sanityClient.fetch);

// Two FAQ entries the way Sanity sends them: both languages in each entry,
// already sorted by their Order field.
const entries = [
  {
    questionEn: "Do I need experience?",
    answerEn: "No, every class has options for all levels.",
    questionEs: "¿Necesito experiencia?",
    answerEs: "No, cada clase tiene opciones para todos los niveles.",
  },
  {
    questionEn: "What should I bring?",
    answerEn: "Water and a towel.",
    questionEs: "¿Qué debo traer?",
    answerEs: "Agua y una toalla.",
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  fetchFromSanity.mockResolvedValue(entries as never);
});

describe("getFaq", () => {
  it("returns the English questions and answers for en", async () => {
    expect(await getFaq("en")).toEqual([
      {
        question: "Do I need experience?",
        answer: "No, every class has options for all levels.",
      },
      { question: "What should I bring?", answer: "Water and a towel." },
    ]);
  });

  it("returns the Spanish questions and answers for es", async () => {
    expect(await getFaq("es")).toEqual([
      {
        question: "¿Necesito experiencia?",
        answer: "No, cada clase tiene opciones para todos los niveles.",
      },
      { question: "¿Qué debo traer?", answer: "Agua y una toalla." },
    ]);
  });

  it("asks Sanity for the FAQ entries, sorted by their Order field", async () => {
    await getFaq("en");
    const query = fetchFromSanity.mock.calls[0][0];
    expect(query).toContain('_type == "faq"');
    expect(query).toContain("order(order asc)");
  });

  it("returns an empty list when there are no FAQ entries yet", async () => {
    fetchFromSanity.mockResolvedValue([] as never);
    expect(await getFaq("en")).toEqual([]);
  });

  // "minutes" = Next.js keeps the answer for about 1 minute, then fetches it
  // again, so a change published in the Studio shows within about a minute.
  it("refreshes from Sanity about every minute", async () => {
    await getFaq("en");
    expect(cacheLife).toHaveBeenCalledWith("minutes");
  });
});
