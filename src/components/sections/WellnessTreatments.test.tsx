// WellnessTreatments: a section per treatment (FLU-130): photos alternating
// sides (photo first on phones), a Book button to Fresha with the mock-up's
// labels, and the partner's section with its own label, quote, credit and
// contacts. Motion (approved 12-30): the photos zoom on hover, and each
// treatment fades up as it's scrolled to (RevealOnScroll, tested in
// useRevealOnScroll.test.tsx). Fake treatments (CONTRIBUTING.md).
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { Treatment } from "@/lib/sanity/wellnessPage";
import { WellnessTreatments } from "./WellnessTreatments";

const freshaUrl = "https://www.fresha.com/test";

const labels = {
  book: "TEST BOOK A TREATMENT",
  bookFacial: "TEST BOOK A FACIAL",
  bookBrows: "TEST BOOK BROWS",
  whatsappSynergy: "TEST WhatsApp Synergy",
  instagram: "TEST INSTAGRAM",
};

function treatment(n: number, englishTitle: string): Treatment {
  return {
    key: `key${n}`,
    englishTitle,
    title: `TEST TITLE ${n}`,
    text: `TEST TEXT ${n}`,
    photo: {
      src: `https://cdn.sanity.io/images/p/d/treatment-${n}.jpg`,
      alt: `TEST PHOTO ${n}`,
    },
  };
}

const partnerTreatment: Treatment = {
  ...treatment(4, "Nutrition and Dietary Consulting"),
  text: "TEST TEXT 4 with Synergy Nutrition",
  partner: {
    name: "Synergy Nutrition",
    label: "Synergy Nutrition TEST LABEL",
    quote: "TEST PARTNER QUOTE",
    credit: "Shawna Barker, BSc., R.H.N.",
    whatsappUrl: "https://wa.me/11112223333",
    instagramUrl: "https://www.instagram.com/test_partner",
  },
};

// The four treatments in the Studio's order, the last one a partner's.
const treatments = [
  treatment(1, "Holistic Facials"),
  treatment(2, "Massage, Reflexology and Reiki"),
  {
    ...treatment(3, "Waxing, Threading and Eyebrows"),
    text: "TEST TEXT 3 with HennaBrows",
  },
  partnerTreatment,
];

function renderTreatments(items = treatments) {
  return render(
    <WellnessTreatments
      treatments={items}
      freshaUrl={freshaUrl}
      labels={labels}
    />,
  );
}

// Each treatment's <section>.
function sections() {
  return [...document.querySelectorAll("section")];
}

describe("WellnessTreatments", () => {
  it("shows a section per treatment, in order, each with its h2, text and photo", () => {
    renderTreatments();
    expect(sections()).toHaveLength(4);
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["TEST TITLE 1", "TEST TITLE 2", "TEST TITLE 3", "TEST TITLE 4"]);
    const first = within(sections()[0]);
    first.getByText("TEST TEXT 1");
    first.getByRole("img", { name: "TEST PHOTO 1" });
  });

  // Between treatments only: the first sits right under the sand strip.
  it("puts a sand line inside the 1200px column between treatments, none above the first", () => {
    renderTreatments();
    const [first, ...rest] = sections();
    expect(first.previousElementSibling).toBeNull();
    for (const section of rest) {
      const line = section.previousElementSibling!;
      expect(line.getAttribute("aria-hidden")).toBe("true");
      const inner = line.firstElementChild!.classList;
      expect(inner.contains("bg-brand-sand")).toBe(true);
      expect(inner.contains("max-w-content")).toBe(true);
    }
    expect(document.querySelectorAll(".bg-brand-sand.h-px")).toHaveLength(3);
  });

  it("zooms each treatment photo on hover, inside a still arch", () => {
    renderTreatments();
    for (const photo of screen.getAllByRole("img")) {
      expect(photo.classList.contains("group-hover/arch:scale-[1.03]")).toBe(
        true,
      );
      const arch = photo.parentElement!.classList;
      expect(arch.contains("group/arch")).toBe(true);
      // The arch itself never moves: no hover lift or shadow on it.
      expect([...arch].some((name) => /hover:|shadow/.test(name))).toBe(false);
    }
  });

  // Photo first, then the text a moment later; nothing hidden with reduced
  // motion (RevealOnScroll's classes).
  it("fades each treatment up as it's scrolled to: the photo, then the text", () => {
    renderTreatments();
    for (const section of sections()) {
      const grid = section.querySelector("[data-reveal]")!;
      // Visible on the first render (the server's page, no JavaScript).
      expect(grid.getAttribute("data-reveal")).toBe("shown");
      expect(grid.classList.contains("group/reveal")).toBe(true);
      const [photoColumn, textColumn] = [...grid.children];
      for (const column of [photoColumn, textColumn]) {
        for (const name of [
          "group-data-[reveal=hidden]/reveal:opacity-0",
          "group-data-[reveal=hidden]/reveal:translate-y-4",
          "duration-600",
          "ease-out",
          "motion-reduce:transition-none",
          "motion-reduce:group-data-[reveal=hidden]/reveal:opacity-100",
        ]) {
          expect(column.classList.contains(name), name).toBe(true);
        }
      }
      expect(photoColumn.classList.contains("delay-150")).toBe(false);
      expect(textColumn.classList.contains("delay-150")).toBe(true);
    }
  });

  it("puts the photo first on phones, and on alternating sides on desktop", () => {
    renderTreatments();
    sections().forEach((section, index) => {
      const grid = section.querySelector(".grid")!;
      const [photoColumn, textColumn] = [...grid.children];
      expect(photoColumn.querySelector("img")).not.toBeNull();
      expect(textColumn.querySelector("h2")).not.toBeNull();
      expect(photoColumn.classList.contains("md:order-last")).toBe(
        index % 2 === 1,
      );
    });
  });

  it("uses the arch-top 4:5 photos", () => {
    renderTreatments();
    for (const photo of screen.getAllByRole("img")) {
      const frame = photo.parentElement!.classList;
      expect(frame.contains("aspect-4/5")).toBe(true);
      expect(
        frame.contains("rounded-[50%_50%_16px_16px/40%_40%_16px_16px]"),
      ).toBe(true);
    }
  });

  it("gives each Feral Flow treatment its mock-up Book label, to Fresha in a new tab", () => {
    renderTreatments();
    const books = sections()
      .slice(0, 3)
      .map((section) => within(section).getByRole("link"));
    expect(books.map((link) => link.textContent)).toEqual([
      "TEST BOOK A FACIAL",
      "TEST BOOK A TREATMENT",
      "TEST BOOK BROWS",
    ]);
    for (const link of books) {
      expect(link.getAttribute("href")).toBe(freshaUrl);
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.classList.contains("bg-brand-black")).toBe(true);
    }
  });

  // A renamed or new treatment still gets a button.
  it("falls back to 'Book a treatment' for a heading it doesn't know", () => {
    renderTreatments([treatment(9, "TEST NEW TREATMENT")]);
    screen.getByRole("link", { name: "TEST BOOK A TREATMENT" });
  });

  describe("a partner's treatment (Synergy Nutrition)", () => {
    function partnerSection() {
      renderTreatments();
      return sections()[3];
    }

    it("shows the partner's label above the heading", () => {
      const section = within(partnerSection());
      const label = section.getByText(/TEST LABEL/);
      expect(
        label.compareDocumentPosition(section.getByRole("heading")) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("shows the quote in italics with a sand line on its left, then the credit", () => {
      const section = within(partnerSection());
      const blockquote = section
        .getByText("TEST PARTNER QUOTE")
        .closest("blockquote")!;
      expect(blockquote.classList.contains("italic")).toBe(true);
      const figure = blockquote.closest("figure")!.classList;
      expect(figure.contains("border-l-2")).toBe(true);
      expect(figure.contains("border-brand-sand")).toBe(true);
      const credit = blockquote.closest("figure")!.querySelector("figcaption")!;
      expect(credit.textContent).toBe("Shawna Barker, BSc., R.H.N.");
      expect(credit.getAttribute("translate")).toBe("no");
    });

    // Capitals would turn "BSc." into "BSC.".
    it("puts only the name in capitals, keeping the credentials as typed", () => {
      const credit = partnerSection().querySelector("figcaption")!;
      expect(credit.classList.contains("uppercase")).toBe(false);
      const name = credit.querySelector(".uppercase")!;
      expect(name.textContent).toBe("Shawna Barker");
    });

    it("has WhatsApp Synergy (filled) and Instagram (outlined), to the partner's own contacts, and no Book button", () => {
      const section = within(partnerSection());
      const links = section.getAllByRole("link");
      expect(links.map((link) => link.textContent)).toEqual([
        "TEST WhatsApp Synergy",
        "TEST INSTAGRAM",
      ]);
      expect(links.map((link) => link.getAttribute("href"))).toEqual([
        "https://wa.me/11112223333",
        "https://www.instagram.com/test_partner",
      ]);
      for (const link of links) {
        expect(link.getAttribute("target")).toBe("_blank");
        expect(link.getAttribute("href")).not.toBe(freshaUrl);
      }
      const [whatsapp, instagram] = links;
      expect(whatsapp.classList.contains("bg-brand-black")).toBe(true);
      expect(whatsapp.classList.contains("border-2")).toBe(false);
      expect(instagram.classList.contains("border-2")).toBe(true);
      expect(instagram.classList.contains("bg-brand-black")).toBe(false);
    });

    // translate="no" on "Synergy", in one <span>: as separate flex items in
    // Button, the space before "Synergy" would be dropped.
    it("marks Synergy translate='no' on the WhatsApp button, keeping the label in one piece", () => {
      const whatsapp = within(partnerSection()).getByRole("link", {
        name: "TEST WhatsApp Synergy",
      });
      expect(whatsapp.childNodes).toHaveLength(1);
      expect(whatsapp.firstChild!.nodeName).toBe("SPAN");
      expect(whatsapp.querySelector("[translate=no]")!.textContent).toBe(
        "Synergy",
      );
    });

    it("leaves out the quote, credit and Instagram when there are none", () => {
      renderTreatments([
        {
          ...partnerTreatment,
          partner: {
            name: "Synergy Nutrition",
            label: "TEST LABEL",
            whatsappUrl: "https://wa.me/11112223333",
          },
        },
      ]);
      expect(document.querySelector("figure")).toBeNull();
      expect(
        screen.getAllByRole("link").map((link) => link.textContent),
      ).toEqual(["TEST WhatsApp Synergy"]);
    });
  });

  it("marks HennaBrows, Synergy Nutrition and Shawna's name translate='no'", () => {
    renderTreatments();
    const kept = [...document.querySelectorAll("[translate=no]")].map(
      (el) => el.textContent,
    );
    expect(kept).toContain("HennaBrows");
    expect(kept).toContain("Synergy Nutrition");
    expect(kept).toContain("Shawna Barker, BSc., R.H.N.");
  });
});
