// CoachDirectory: the Coaches page's filter buttons, cards and pop-up
// (FLU-127).
// - Filter buttons in a group: All (chosen first) + each class; choosing one
//   shows only the coaches who teach it
// - Cards: 2 per row on phones, 4 on desktop; a 4:5 photo, the name and
//   classes; each opens the pop-up
// - Closing the pop-up puts focus back on the card that opened it
// - Coach and class names have translate="no" (FLU-77)
// Coaches and labels are fake (CONTRIBUTING.md).
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { CoachProfile } from "@/lib/sanity/coachesPage";
import { CoachDirectory } from "./CoachDirectory";

const labels = {
  filter: "TEST FILTER",
  all: "TEST ALL",
  list: "TEST COACHES",
  teaches: "TEST TEACHES",
  close: "TEST CLOSE",
  schedule: "TEST SCHEDULE",
  headCoach: "TEST HEAD COACH",
};

function fakeCoach(n: number, classes: string[]): CoachProfile {
  return {
    id: `test-coach-${n}`,
    name: `TEST COACH ${n}`,
    classes,
    photo: {
      portrait: `https://cdn.sanity.io/images/p/d/portrait-${n}.jpg`,
      landscape: `https://cdn.sanity.io/images/p/d/landscape-${n}.jpg`,
      alt: `TEST PHOTO ${n}`,
    },
    bio: `TEST BIO ${n}`,
    headCoach: false,
  };
}

const coaches = [
  fakeCoach(1, ["Bike & Beats"]),
  fakeCoach(2, ["Strength & Tempo", "Sculpt & Pulse"]),
  fakeCoach(3, ["Bike & Beats", "Sculpt & Pulse"]),
];
const classNames = ["Bike & Beats", "Strength & Tempo", "Sculpt & Pulse"];

function renderDirectory() {
  return render(
    <CoachDirectory
      scheduleHref="/en/schedule"
      coaches={coaches}
      classNames={classNames}
      labels={labels}
    />,
  );
}

// The names on the cards shown, in order.
function shownNames() {
  const list = screen.getByRole("list", { name: "TEST COACHES" });
  return within(list)
    .getAllByRole("listitem")
    .map((item) => item.querySelector("[translate=no]")!.textContent);
}

function chip(name: string) {
  const group = screen.getByRole("group", { name: "TEST FILTER" });
  return within(group).getByRole("button", { name });
}

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove("overflow-hidden");
});

describe("CoachDirectory", () => {
  it("shows All and each class as filter buttons, with All chosen", () => {
    renderDirectory();
    const group = screen.getByRole("group", { name: "TEST FILTER" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual([
      "TEST ALL",
      ...classNames,
    ]);
    expect(
      buttons.map((button) => button.getAttribute("aria-pressed")),
    ).toEqual(["true", "false", "false", "false"]);
  });

  it("shows every coach at first, in Sanity's order", () => {
    renderDirectory();
    expect(shownNames()).toEqual([
      "TEST COACH 1",
      "TEST COACH 2",
      "TEST COACH 3",
    ]);
  });

  it("shows only the coaches who teach the chosen class", async () => {
    renderDirectory();
    await userEvent.click(chip("Sculpt & Pulse"));
    expect(shownNames()).toEqual(["TEST COACH 2", "TEST COACH 3"]);
    expect(chip("Sculpt & Pulse").getAttribute("aria-pressed")).toBe("true");
    expect(chip("TEST ALL").getAttribute("aria-pressed")).toBe("false");
    expect(chip("Sculpt & Pulse").classList.contains("bg-brand-black")).toBe(
      true,
    );

    await userEvent.click(chip("Bike & Beats"));
    expect(shownNames()).toEqual(["TEST COACH 1", "TEST COACH 3"]);

    await userEvent.click(chip("TEST ALL"));
    expect(shownNames()).toHaveLength(3);
    expect(chip("TEST ALL").getAttribute("aria-pressed")).toBe("true");
  });

  // The hover's sand fades in at the pace of Button's hover sweep (300ms,
  // ease-out, BRAND.md), not straight away; not with reduced motion.
  it("fades the filter buttons' colours over 300ms, except with reduced motion", () => {
    renderDirectory();
    for (const name of ["TEST ALL", ...classNames]) {
      const classes = chip(name).classList;
      for (const expected of [
        "transition-colors",
        "duration-300",
        "ease-out",
        "motion-reduce:transition-none",
        "hover:bg-brand-sand",
      ]) {
        // The chosen one (All) is black and has no sand hover.
        if (name === "TEST ALL" && expected === "hover:bg-brand-sand") continue;
        expect(classes.contains(expected), `${name}: ${expected}`).toBe(true);
      }
    }
  });

  it("marks the class filter buttons translate='no', but not All", () => {
    renderDirectory();
    expect(chip("TEST ALL").hasAttribute("translate")).toBe(false);
    for (const name of classNames) {
      expect(chip(name).getAttribute("translate"), name).toBe("no");
    }
  });

  it("lays the cards out 2 per row on phones and 4 on desktop", () => {
    renderDirectory();
    const list = screen.getByRole("list", { name: "TEST COACHES" }).classList;
    expect(list.contains("grid")).toBe(true);
    expect(list.contains("grid-cols-2")).toBe(true);
    expect(list.contains("md:grid-cols-4")).toBe(true);
  });

  it("shows each card's 4:5 photo, name and classes, with the names marked translate='no'", () => {
    renderDirectory();
    const card = screen.getByRole("button", { name: /TEST COACH 2/ });
    expect(card.getAttribute("aria-haspopup")).toBe("dialog");
    const photo = within(card).getByRole("img", { name: "TEST PHOTO 2" });
    expect(decodeURIComponent(photo.getAttribute("src")!)).toContain(
      "portrait-2.jpg",
    );
    expect(photo.parentElement!.classList.contains("aspect-[4/5]")).toBe(true);
    const name = within(card).getByText("TEST COACH 2");
    expect(name.getAttribute("translate")).toBe("no");
    expect(name.classList.contains("text-[22px]")).toBe(true);
    expect(name.classList.contains("md:text-[30px]")).toBe(true);
    for (const className of ["Strength & Tempo", "Sculpt & Pulse"]) {
      const line = within(card).getByText(className);
      expect(line.getAttribute("translate"), className).toBe("no");
      expect(line.classList.contains("text-[17px]")).toBe(true);
      expect(line.classList.contains("md:text-[19px]")).toBe(true);
    }
  });

  // Two coaches can share a name: each still gets their own card (the key is
  // Sanity's id, not the name), and each card opens its own coach.
  it("keeps two coaches with the same name apart", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const twins = [
      { ...fakeCoach(1, ["Bike & Beats"]), name: "TEST TWIN" },
      { ...fakeCoach(2, ["Sculpt & Pulse"]), name: "TEST TWIN" },
    ];
    render(
      <CoachDirectory
        scheduleHref="/en/schedule"
        coaches={twins}
        classNames={classNames}
        labels={labels}
      />,
    );
    const cards = screen.getAllByRole("button", { name: /TEST TWIN/ });
    expect(cards).toHaveLength(2);
    // No React warning about two children with the same key.
    expect(
      errors.mock.calls.some((call) => String(call[0]).includes("same key")),
    ).toBe(false);
    errors.mockRestore();

    // Filtering keeps the right one.
    await userEvent.click(chip("Sculpt & Pulse"));
    expect(screen.getAllByRole("button", { name: /TEST TWIN/ })).toHaveLength(
      1,
    );
    within(screen.getByRole("list", { name: "TEST COACHES" })).getByRole(
      "img",
      {
        name: "TEST PHOTO 2",
      },
    );

    // Each card opens its own coach.
    await userEvent.click(chip("TEST ALL"));
    await userEvent.click(
      screen.getAllByRole("button", { name: /TEST TWIN/ })[1],
    );
    within(screen.getByRole("dialog", { name: "TEST TWIN" })).getByText(
      "TEST BIO 2",
    );
  });

  it("opens the coach's pop-up from their card", async () => {
    renderDirectory();
    expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: /TEST COACH 3/ }));
    const dialog = screen.getByRole("dialog", { name: "TEST COACH 3" });
    within(dialog).getByText("TEST BIO 3");
  });

  it("puts focus back on the card when the pop-up closes with Escape", async () => {
    renderDirectory();
    const card = screen.getByRole("button", { name: /TEST COACH 2/ });
    await userEvent.click(card);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(card);
  });

  it("puts focus back on the card when the pop-up closes with ×", async () => {
    renderDirectory();
    await userEvent.click(chip("Bike & Beats"));
    const card = screen.getByRole("button", { name: /TEST COACH 3/ });
    await userEvent.click(card);
    await userEvent.click(screen.getByRole("button", { name: "TEST CLOSE" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(card);
  });

  // The Studio's Head coach switch: a "Head coach" label on their card only,
  // not on anyone else's, and not in the pop-up (12-30).
  it("shows the Head coach label on the head coach's card only, not in the pop-up", async () => {
    render(
      <CoachDirectory
        scheduleHref="/en/schedule"
        coaches={[{ ...coaches[0], headCoach: true }, ...coaches.slice(1)]}
        classNames={classNames}
        labels={labels}
      />,
    );
    const headCard = screen.getByRole("button", { name: /TEST COACH 1/ });
    within(headCard).getByText("TEST HEAD COACH");
    expect(screen.getAllByText("TEST HEAD COACH")).toHaveLength(1);
    await userEvent.click(headCard);
    expect(
      within(screen.getByRole("dialog")).queryByText("TEST HEAD COACH"),
    ).toBeNull();
  });
});
