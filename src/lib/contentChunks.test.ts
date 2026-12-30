// Tests for the converters: a Sanity entry → its English and Spanish chunks.
// They only turn text into text, so nothing is faked here.
import { describe, expect, it } from "vitest";
import {
  classToChunks,
  coachToChunks,
  contentToChunks,
  faqToChunks,
  sectionToChunks,
  studioToChunks,
} from "./contentChunks";

const dropIn = {
  _id: "faq-1",
  questionEn: "Can I drop in?",
  answerEn: "Yes, drop-ins are welcome.",
  questionEs: "¿Puedo tomar una clase suelta?",
  answerEs: "Sí, son bienvenidas.",
};
const studio = {
  _id: "studioDetails",
  phone: "+52 000 000 0000",
  address: {
    street: "Calle 1",
    city: "Puerto Escondido",
    region: "Oaxaca",
    postalCode: "70934",
  },
  hours: [
    {
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "06:30",
      closes: "11:30",
    },
    { days: ["Saturday"], opens: "09:00", closes: "12:30" },
  ],
};
const bike = {
  _id: "class-1",
  name: "Bike & Beats",
  descriptionEn: "Indoor cycling to music.",
  descriptionEs: "Ciclismo indoor con música.",
};
const isa = { _id: "coach-1", name: "Isa", classes: ["Bike & Beats"] };
const sofi = {
  _id: "coach-2",
  name: "Sofi",
  classes: ["Bike & Beats", "Strength & Tempo"],
};
const ale = { _id: "coach-3", name: "Ale", classes: ["Sculpt & Pulse"] };
const section = (_id: string) => ({
  _id,
  titleEn: "Our title",
  introEn: "Our intro.",
  titleEs: "Nuestro título",
  introEs: "Nuestra intro.",
});

describe("faqToChunks", () => {
  it("makes an English and a Spanish chunk, each with the question and answer", () => {
    expect(faqToChunks(dropIn)).toEqual([
      {
        source_id: "faq-1",
        source_type: "faq",
        language: "en",
        title: "Can I drop in?",
        content: "Can I drop in?\nYes, drop-ins are welcome.",
      },
      {
        source_id: "faq-1",
        source_type: "faq",
        language: "es",
        title: "¿Puedo tomar una clase suelta?",
        content: "¿Puedo tomar una clase suelta?\nSí, son bienvenidas.",
      },
    ]);
  });
});

describe("studioToChunks", () => {
  it("has the address, the phone and every opening time, in each language", () => {
    const [en, es] = studioToChunks(studio);
    for (const chunk of [en, es]) {
      expect(chunk.content).toContain(
        "Calle 1, Puerto Escondido, Oaxaca 70934",
      );
      expect(chunk.content).toContain("+52 000 000 0000");
    }
    expect(en.content).toContain("Mon–Fri · 6:30–11:30 AM");
    expect(en.content).toContain("Sat · 9:00 AM–12:30 PM");
    expect(es.content).toContain("Lun–Vie · 6:30–11:30");
    expect(es.content).toContain("Sáb · 9:00–12:30");
  });
});

describe("classToChunks", () => {
  it("has the description and only the coaches who teach it", () => {
    const [en, es] = classToChunks(bike, [isa, sofi, ale]);
    expect(en.content).toContain("Indoor cycling to music.");
    expect(en.content).toContain(
      "Coaches who teach Bike & Beats: Isa and Sofi.",
    );
    expect(es.content).toContain("Ciclismo indoor con música.");
    expect(es.content).toContain("Coaches que dan Bike & Beats: Isa y Sofi.");
    expect(en.content + es.content).not.toContain("Ale");
  });

  it("leaves out the coaches line when nobody teaches it yet", () => {
    const [en, es] = classToChunks(bike, [ale]);
    expect(en.content).not.toContain("Coaches");
    expect(es.content).not.toContain("Coaches");
  });
});

describe("coachToChunks", () => {
  it("has the coach's name and classes, in each language", () => {
    const [en, es] = coachToChunks(sofi);
    expect(en.content).toBe(
      "Sofi is a coach at Flux Fitness Studio. Classes: Bike & Beats, Strength & Tempo.",
    );
    expect(es.content).toBe(
      "Sofi es coach en Flux Fitness Studio. Clases: Bike & Beats, Strength & Tempo.",
    );
  });

  // Sanity sends null for a list nobody has filled in.
  it("still works for a coach without classes", () => {
    const [en] = coachToChunks({ ...sofi, classes: null as never });
    expect(en.content).toBe("Sofi is a coach at Flux Fitness Studio.");
  });

  // The Studio's Head coach switch: "Who's the head coach?" finds them.
  it("says the head coach is the head coach, in each language", () => {
    const [en, es] = coachToChunks({ ...sofi, headCoach: true });
    expect(en.content).toBe(
      "Sofi is the head coach at Flux Fitness Studio. Classes: Bike & Beats, Strength & Tempo.",
    );
    expect(es.content).toBe(
      "Sofi es el head coach en Flux Fitness Studio. Clases: Bike & Beats, Strength & Tempo.",
    );
  });

  // Off, or saved before the switch existed (null): an ordinary coach.
  it.each([false, null])("calls a coach with headCoach %s a coach", (value) => {
    const [en] = coachToChunks({ ...sofi, headCoach: value });
    expect(en.content).toMatch(/^Sofi is a coach at/);
  });
});

describe("sectionToChunks", () => {
  it("has the title and the intro", () => {
    const [en, es] = sectionToChunks(section("aboutSection"));
    expect(en.content).toBe("Our title\nOur intro.");
    expect(es.content).toBe("Nuestro título\nNuestra intro.");
  });
});

describe("contentToChunks", () => {
  const everything = {
    faqs: [dropIn],
    studio,
    classes: [bike],
    coaches: [isa, sofi],
    about: section("aboutSection"),
    classesSection: section("classesSection"),
    coachesSection: section("coachesSection"),
  };

  it("makes 2 chunks for every entry: one English, one Spanish", () => {
    const chunks = contentToChunks(everything);
    const ids = [
      "faq-1",
      "studioDetails",
      "class-1",
      "coach-1",
      "coach-2",
      "aboutSection",
      "classesSection",
      "coachesSection",
    ];
    expect(
      chunks.map((chunk) => `${chunk.source_id} ${chunk.language}`),
    ).toEqual(ids.flatMap((id) => [`${id} en`, `${id} es`]));
  });

  it("lists every class and every coach in their section's chunk", () => {
    const chunks = contentToChunks(everything);
    const content = (id: string, language: string) =>
      chunks.find((c) => c.source_id === id && c.language === language)
        ?.content;
    expect(content("classesSection", "en")).toContain(
      "All classes: Bike & Beats.",
    );
    expect(content("coachesSection", "en")).toContain(
      "All coaches: Isa and Sofi.",
    );
    expect(content("coachesSection", "es")).toContain(
      "Todos los coaches: Isa y Sofi.",
    );
  });

  it("skips entries that aren't published", () => {
    const chunks = contentToChunks({
      ...everything,
      studio: null,
      about: null,
      classesSection: null,
      coachesSection: null,
    });
    expect(chunks).toHaveLength(8);
  });
});
