// CoachDialog: the pop-up with one coach's details (FLU-127).
// - A dialog named after the coach; focus moves into it when it opens
// - Escape, × and a click on the dimmed page close it
// - The page behind is inert and can't scroll while it's open; Tab stays
//   inside
// - Photo (4:3 on phones, 4:5 on desktop), "Teaches" with the classes, bio,
//   fun fact (each only if there is one), View schedule (Fitco, new tab)
// - Coach and class names have translate="no" (FLU-77)
// Coaches and labels are fake (CONTRIBUTING.md).
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { CoachProfile } from "@/lib/sanity/coachesPage";
import { fitcoScheduleUrl } from "@/lib/site";
import { CoachDialog } from "./CoachDialog";

const labels = {
  teaches: "TEST TEACHES",
  close: "TEST CLOSE",
  schedule: "TEST SCHEDULE",
  headCoach: "TEST HEAD COACH",
};

function fakeCoach(overrides: Partial<CoachProfile> = {}): CoachProfile {
  return {
    id: "test-coach",
    name: "TEST COACH",
    classes: ["Bike & Beats", "Sculpt & Pulse"],
    photo: {
      portrait: "https://cdn.sanity.io/images/p/d/portrait.jpg",
      landscape: "https://cdn.sanity.io/images/p/d/landscape.jpg",
      alt: "TEST PHOTO",
    },
    bio: "TEST BIO",
    funFact: "TEST FUN FACT",
    headCoach: false,
    ...overrides,
  };
}

// The dialog over a fake page with a button behind it, like the real page.
function renderDialog(coach = fakeCoach()) {
  const onClose = vi.fn();
  const result = render(
    <>
      <button type="button">TEST BEHIND</button>
      <CoachDialog coach={coach} labels={labels} onClose={onClose} />
    </>,
  );
  return { onClose, ...result };
}

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove("overflow-hidden");
});

describe("CoachDialog", () => {
  it("is a modal dialog named after the coach, with focus on it", () => {
    renderDialog();
    const dialog = screen.getByRole("dialog", { name: "TEST COACH" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(document.activeElement).toBe(dialog);
  });

  it("closes on Escape", async () => {
    const { onClose } = renderDialog();
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes with the × button", async () => {
    const { onClose } = renderDialog();
    await userEvent.click(screen.getByRole("button", { name: "TEST CLOSE" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on a click on the dimmed page, which Tab and screen readers skip", async () => {
    const { onClose } = renderDialog();
    const backdrop = document.querySelector<HTMLElement>(
      "[data-coach-backdrop]",
    )!;
    expect(backdrop.getAttribute("aria-hidden")).toBe("true");
    expect(backdrop.tagName).toBe("DIV");
    expect(backdrop.hasAttribute("tabindex")).toBe(false);
    await userEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("doesn't close on a click inside the dialog", async () => {
    const { onClose } = renderDialog();
    await userEvent.click(screen.getByText("TEST BIO"));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("makes the page behind inert and stops it scrolling, and gives both back when it closes", () => {
    const { unmount } = renderDialog();
    const behind = screen.getByText("TEST BEHIND");
    expect(behind.closest("[inert]")).not.toBeNull();
    expect(document.documentElement.classList.contains("overflow-hidden")).toBe(
      true,
    );
    unmount();
    expect(document.querySelector("[inert]")).toBeNull();
    expect(document.documentElement.classList.contains("overflow-hidden")).toBe(
      false,
    );
  });

  it("keeps Tab inside: from the last control back to the first, and Shift+Tab the other way", async () => {
    renderDialog();
    const schedule = screen.getByRole("link", { name: "TEST SCHEDULE" });
    const close = screen.getByRole("button", { name: "TEST CLOSE" });
    // From the dialog itself, Shift+Tab goes to the last control (×).
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(close);
    // From the last, Tab goes back to the first.
    await userEvent.tab();
    expect(document.activeElement).toBe(schedule);
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(close);
  });

  it("shows 'Teaches' with each class, bio, fun fact and View schedule", () => {
    renderDialog();
    screen.getByText("TEST TEACHES");
    const classes = screen.getAllByRole("listitem");
    expect(classes.map((item) => item.textContent)).toEqual([
      "Bike & Beats",
      "Sculpt & Pulse",
    ]);
    screen.getByText("TEST BIO");
    expect(screen.getByText("TEST FUN FACT").classList.contains("italic")).toBe(
      true,
    );
    const schedule = screen.getByRole("link", { name: "TEST SCHEDULE" });
    expect(schedule.getAttribute("href")).toBe(fitcoScheduleUrl);
    expect(schedule.getAttribute("target")).toBe("_blank");
  });

  // Outlined pills looked like the site's buttons and the class filters, so
  // the classes are sand tags with small corners and no outline (12-30).
  it("shows the classes as sand tags, not pills", () => {
    renderDialog();
    for (const item of screen.getAllByRole("listitem")) {
      const classes = [...item.classList];
      expect(classes, item.textContent!).toContain("bg-brand-sand");
      expect(classes, item.textContent!).not.toContain("rounded-full");
      expect(classes.filter((name) => name.startsWith("border"))).toEqual([]);
    }
  });

  it("uses the mock-up's text sizes for the bio and fun fact", () => {
    renderDialog();
    for (const text of ["TEST BIO", "TEST FUN FACT"]) {
      const classes = screen.getByText(text).classList;
      expect(classes.contains("text-[17px]"), text).toBe(true);
      expect(classes.contains("md:text-[19px]"), text).toBe(true);
    }
  });

  it("leaves out a missing bio and fun fact", () => {
    renderDialog(fakeCoach({ bio: undefined, funFact: undefined }));
    expect(screen.queryByText("TEST BIO")).toBeNull();
    expect(screen.queryByText("TEST FUN FACT")).toBeNull();
    screen.getByRole("link", { name: "TEST SCHEDULE" });
  });

  it("leaves out 'Teaches' when the coach has no classes", () => {
    renderDialog(fakeCoach({ classes: [] }));
    expect(screen.queryByText("TEST TEACHES")).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("shows the 4:3 photo on phones and the 4:5 one on desktop", () => {
    renderDialog();
    const [phone, desktop] = screen.getAllByRole("img", { name: "TEST PHOTO" });
    expect(decodeURIComponent(phone.getAttribute("src")!)).toContain(
      "landscape.jpg",
    );
    expect(phone.parentElement!.classList.contains("aspect-[4/3]")).toBe(true);
    expect(phone.parentElement!.classList.contains("md:hidden")).toBe(true);
    expect(decodeURIComponent(desktop.getAttribute("src")!)).toContain(
      "portrait.jpg",
    );
    expect(desktop.parentElement!.classList.contains("hidden")).toBe(true);
    expect(desktop.parentElement!.classList.contains("md:block")).toBe(true);
  });

  it("is a bottom sheet on phones and centred on desktop", () => {
    renderDialog();
    const layer = screen.getByRole("dialog").parentElement!.classList;
    expect(layer.contains("items-end")).toBe(true);
    expect(layer.contains("md:items-center")).toBe(true);
  });

  it("marks the coach's name and the classes translate='no'", () => {
    renderDialog();
    expect(
      screen
        .getByRole("heading", { level: 2, name: "TEST COACH" })
        .getAttribute("translate"),
    ).toBe("no");
    for (const item of screen.getAllByRole("listitem")) {
      expect(item.getAttribute("translate")).toBe("no");
    }
    expect(screen.getByText("TEST TEACHES").hasAttribute("translate")).toBe(
      false,
    );
  });

  // The Studio's Head coach switch: the label under the name, only for them.
  it("shows the Head coach label for the head coach only", () => {
    renderDialog(fakeCoach({ headCoach: true }));
    screen.getByText("TEST HEAD COACH");
    cleanup();
    renderDialog(fakeCoach({ headCoach: false }));
    expect(screen.queryByText("TEST HEAD COACH")).toBeNull();
  });

  // Above the name, not under it: under it, it stacked on "Teaches" (12-30).
  it("puts the Head coach label above the coach's name", () => {
    renderDialog(fakeCoach({ headCoach: true }));
    const label = screen.getByText("TEST HEAD COACH");
    const name = screen.getByRole("heading", { name: "TEST COACH" });
    expect(
      label.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
