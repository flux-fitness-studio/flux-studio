// Unit tests for MobileMenu (FLU-107): opening and closing the phone menu with
// the mouse and the keyboard. What the Header puts inside it is tested in
// Header.test.tsx. jsdom doesn't do CSS, so "only below 1024px" (lg:hidden) is
// checked by its class name.
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MobileMenu } from "./MobileMenu";

// Fake text, so a label typed straight into the component can't pass the tests
// (CONTRIBUTING.md, "Text").
const labels = { open: "TEST OPEN", close: "TEST CLOSE" };

function renderMenu() {
  return render(
    <MobileMenu labels={labels}>
      <a href="#test">TEST LINK</a>
      <p>TEST TEXT</p>
    </MobileMenu>,
  );
}

function isOpen() {
  return screen.queryByRole("link", { name: "TEST LINK" }) !== null;
}

// Opens the menu with a click and checks that it did.
async function openMenu() {
  const user = userEvent.setup();
  renderMenu();
  await user.click(screen.getByRole("button", { name: "TEST OPEN" }));
  expect(isOpen()).toBe(true);
  return user;
}

describe("MobileMenu", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts closed", () => {
    renderMenu();
    const button = screen.getByRole("button", { name: "TEST OPEN" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(isOpen()).toBe(false);
  });

  it("opens with the button, which then says it closes the menu", async () => {
    await openMenu();
    const button = screen.getByRole("button", { name: "TEST CLOSE" });
    expect(button.getAttribute("aria-expanded")).toBe("true");
  });

  it("closes with the button", async () => {
    const user = await openMenu();
    await user.click(screen.getByRole("button", { name: "TEST CLOSE" }));
    expect(isOpen()).toBe(false);
  });

  it("closes with Escape and puts focus back on the button", async () => {
    const user = await openMenu();
    await user.tab(); // from the button into the menu
    expect(document.activeElement?.textContent).toBe("TEST LINK");

    await user.keyboard("{Escape}");

    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "TEST OPEN" }),
    );
  });

  // The link goes away with the menu, so focus has to go somewhere: a visitor
  // coming back from Fitco's tab would otherwise lose their place.
  it("closes when a link in it is chosen and puts focus back on the button", async () => {
    const user = await openMenu();
    await user.tab(); // from the button to the link
    await user.keyboard("{Enter}");

    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "TEST OPEN" }),
    );
  });

  it("stays open when something that isn't a link is clicked", async () => {
    const user = await openMenu();
    await user.click(screen.getByText("TEST TEXT"));
    expect(isOpen()).toBe(true);
  });

  // From 1024px the Header shows everything in a row (768px until FLU-127).
  it("closes when the window gets wide enough for the row, not before", async () => {
    vi.stubGlobal("innerWidth", 375);
    await openMenu();

    // A 768px tablet keeps the menu now.
    vi.stubGlobal("innerWidth", 1023);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(isOpen()).toBe(true);

    vi.stubGlobal("innerWidth", 1024);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(isOpen()).toBe(false);
  });

  it("only shows below 1024px (phones and tablets)", () => {
    const { container } = renderMenu();
    expect(container.firstElementChild?.classList).toContain("lg:hidden");
    expect(container.firstElementChild?.classList).not.toContain("md:hidden");
  });
});
