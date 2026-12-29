// Tests for the shared pop-up helpers (FLU-127, moved from ChatWindow):
// making the rest of the page inert, and keeping Tab inside the pop-up.
// ChatWindow.test.tsx and CoachDialog.test.tsx also check them in use.
import { afterEach, describe, expect, it, vi } from "vitest";
import { keepTabInside, makeRestOfPageInert } from "./inert";

afterEach(() => {
  document.body.innerHTML = "";
});

// <body>
//   <header>…</header>
//   <main><p>…</p><div id="popup">…</div><aside>…</aside></main>
//   <footer inert>…</footer>   (already inert before the pop-up opened)
function buildPage() {
  document.body.innerHTML = `
    <header><a href="/">TEST LOGO</a></header>
    <main>
      <p>TEST TEXT</p>
      <div id="popup"><button>TEST INSIDE</button></div>
      <aside>TEST ASIDE</aside>
    </main>
    <footer inert>TEST FOOTER</footer>
  `;
  const get = (selector: string) => document.querySelector(selector)!;
  return {
    popup: get("#popup") as HTMLElement,
    header: get("header"),
    main: get("main"),
    text: get("p"),
    aside: get("aside"),
    footer: get("footer"),
  };
}

describe("makeRestOfPageInert", () => {
  it("makes everything beside the pop-up inert, at every level up to <body>", () => {
    const page = buildPage();
    makeRestOfPageInert(page.popup);
    for (const element of [page.header, page.text, page.aside]) {
      expect(element.hasAttribute("inert"), element.tagName).toBe(true);
    }
  });

  it("leaves the pop-up and the elements around it usable", () => {
    const page = buildPage();
    makeRestOfPageInert(page.popup);
    expect(page.popup.closest("[inert]")).toBeNull();
    expect(page.main.hasAttribute("inert")).toBe(false);
  });

  it("gives the page back, except what was already inert before", () => {
    const page = buildPage();
    const giveBack = makeRestOfPageInert(page.popup);
    giveBack();
    for (const element of [page.header, page.text, page.aside]) {
      expect(element.hasAttribute("inert"), element.tagName).toBe(false);
    }
    expect(page.footer.hasAttribute("inert")).toBe(true);
  });
});

describe("keepTabInside", () => {
  // A pop-up with three controls (a disabled one Tab skips), and a fake key.
  function buildPopup() {
    document.body.innerHTML = `
      <div id="popup" tabindex="-1">
        <button id="first">TEST FIRST</button>
        <button disabled>TEST DISABLED</button>
        <a id="middle" href="/x">TEST LINK</a>
        <a>TEST NOT A LINK</a>
        <button id="last">TEST LAST</button>
      </div>`;
    const get = (id: string) => document.getElementById(id) as HTMLElement;
    return {
      popup: get("popup"),
      first: get("first"),
      middle: get("middle"),
      last: get("last"),
    };
  }
  function key(name: string, shiftKey = false) {
    return { key: name, shiftKey, preventDefault: vi.fn() };
  }

  it("sends Tab from the last control back to the first", () => {
    const { popup, first, last } = buildPopup();
    last.focus();
    const tab = key("Tab");
    keepTabInside(tab, popup);
    expect(document.activeElement).toBe(first);
    expect(tab.preventDefault).toHaveBeenCalled();
  });

  it("sends Shift+Tab from the first control to the last", () => {
    const { popup, first, last } = buildPopup();
    first.focus();
    keepTabInside(key("Tab", true), popup);
    expect(document.activeElement).toBe(last);
  });

  it("sends Shift+Tab from the pop-up itself to the last control", () => {
    const { popup, last } = buildPopup();
    popup.focus();
    keepTabInside(key("Tab", true), popup);
    expect(document.activeElement).toBe(last);
  });

  it("lets Tab move normally in the middle", () => {
    const { popup, middle } = buildPopup();
    middle.focus();
    const tab = key("Tab");
    keepTabInside(tab, popup);
    expect(document.activeElement).toBe(middle); // the browser moves it
    expect(tab.preventDefault).not.toHaveBeenCalled();
  });

  it("ignores other keys", () => {
    const { popup, last } = buildPopup();
    last.focus();
    const enter = key("Enter");
    keepTabInside(enter, popup);
    expect(document.activeElement).toBe(last);
    expect(enter.preventDefault).not.toHaveBeenCalled();
  });

  it("does nothing in a pop-up with no controls", () => {
    document.body.innerHTML = `<div id="empty" tabindex="-1">TEST</div>`;
    const empty = document.getElementById("empty")!;
    empty.focus();
    const tab = key("Tab", true);
    keepTabInside(tab, empty);
    expect(tab.preventDefault).not.toHaveBeenCalled();
  });
});
