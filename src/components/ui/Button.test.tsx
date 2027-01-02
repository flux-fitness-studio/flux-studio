// Unit tests for the Button component covering label rendering, href forwarding,
// primary/secondary variants, dark/light tones, internal vs. external link behavior,
// and the native <button> version (no href).
import { createRef } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "./Button";

describe("Button", () => {
  it("renders its label text", () => {
    render(<Button href="/schedule">Book a class</Button>);
    screen.getByRole("link", { name: "Book a class" });
  });

  it("links to the href it is given", () => {
    render(<Button href="https://fitco.example.com">Book a class</Button>);
    const link = screen.getByRole("link", { name: "Book a class" });
    expect(link.getAttribute("href")).toBe("https://fitco.example.com");
  });

  it("uses the primary style by default", () => {
    render(<Button href="/schedule">Book a class</Button>);
    const link = screen.getByRole("link", { name: "Book a class" });
    expect(link.className).toContain("bg-brand-black");
    expect(link.className).toContain("text-brand-white");
  });

  it("uses the secondary style when asked", () => {
    render(
      <Button href="/schedule" variant="secondary">
        Book a class
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Book a class" });
    expect(link.className).toContain("border-2");
    expect(link.className).toContain("border-brand-black");
    expect(link.className).toContain("text-brand-black");
    expect(link.className).toContain("hover:bg-brand-sand");
  });

  // Join Flux over the Hero (FLU-110). The text turns black on hover, because
  // white on sand is hard to read.
  it("outlines the secondary style in white on dark backgrounds", () => {
    render(
      <Button href="/en" variant="secondary" tone="light">
        Join
      </Button>,
    );
    const classes = screen.getByRole("link", { name: "Join" }).classList;
    for (const name of [
      "border-2",
      "border-brand-white",
      "text-brand-white",
      "hover:bg-brand-sand",
      "hover:text-brand-black",
      "focus-visible:outline-brand-white",
    ]) {
      expect(classes.contains(name), `missing class ${name}`).toBe(true);
    }
    expect(classes.contains("border-brand-black")).toBe(false);
    expect(classes.contains("bg-brand-white/90")).toBe(false);
  });

  it("is 44px tall when size is small", () => {
    render(
      <Button href="/en" size="small">
        Join
      </Button>,
    );
    const classes = screen.getByRole("link", { name: "Join" }).classList;
    expect(classes.contains("min-h-11")).toBe(true);
    expect(classes.contains("min-h-12")).toBe(false);
  });

  it("uses a soft off-white fill with black text on dark backgrounds", () => {
    render(
      <Button href="/en" tone="light">
        Book a class
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Book a class" });
    expect(link.className).toContain("bg-brand-white/90");
    expect(link.className).toContain("text-brand-black");
  });

  it("is taller on desktop when size is large, but not by default", () => {
    render(
      <>
        <Button href="/en">Normal</Button>
        <Button href="/en" size="large">
          Large
        </Button>
      </>,
    );
    const normal = screen.getByRole("link", { name: "Normal" });
    const large = screen.getByRole("link", { name: "Large" });
    expect(normal.className).not.toContain("md:min-h-16");
    expect(large.className).toContain("md:min-h-16");
  });

  it("uses a white focus ring on dark backgrounds", () => {
    render(
      <Button href="/en" tone="light">
        Book a class
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Book a class" });
    expect(link.className).toContain("focus-visible:outline-brand-white");
    expect(link.className).not.toContain("focus-visible:outline-brand-black");
  });

  it("uses the dark tone by default", () => {
    render(<Button href="/schedule">Book a class</Button>);
    const link = screen.getByRole("link", { name: "Book a class" });
    expect(link.className).toContain("bg-brand-black");
    expect(link.className).toContain("text-brand-white");
    expect(link.className).toContain("focus-visible:outline-brand-black");
    expect(link.className).not.toContain("bg-brand-white");
  });

  // FLU-108: every button looks clickable. Tailwind v4 gives a <button> the
  // plain arrow cursor, so Button asks for the pointer, links and <button>s.
  it("shows the pointer cursor, as a link and as a <button>", () => {
    render(
      <>
        <Button href="/en">TEST LINK</Button>
        <Button onClick={() => {}}>TEST BUTTON</Button>
      </>,
    );
    for (const element of [
      screen.getByRole("link", { name: "TEST LINK" }),
      screen.getByRole("button", { name: "TEST BUTTON" }),
    ]) {
      expect(element.classList.contains("cursor-pointer")).toBe(true);
    }
  });

  // FLU-108: every button is a hover group, so what's inside it (like the
  // chat launcher's icon and label) can change when the button is hovered.
  it("is a hover group for what's inside it, as a link and as a <button>", () => {
    render(
      <>
        <Button href="/en">TEST LINK</Button>
        <Button onClick={() => {}}>TEST BUTTON</Button>
      </>,
    );
    for (const element of [
      screen.getByRole("link", { name: "TEST LINK" }),
      screen.getByRole("button", { name: "TEST BUTTON" }),
    ]) {
      expect(element.classList.contains("group")).toBe(true);
    }
  });

  // FLU-108: the primary button's hover (BRAND.md, Buttons), the same for
  // both tones. A layer sweeps in diagonally from the bottom left corner,
  // the text and icon change colour, and a thin ring keeps the button's edge
  // visible. The layer is the button's ::before (no extra element inside
  // it), clipped to the pill shape.
  // - Black button (dark tone): brand-sand to brand-white, black text, black
  //   ring (for the white page)
  // - White button (light tone, over photos and dark sections): brand-sand
  //   to brand-black, white text, white ring (for the dark background)
  const sweepShared = [
    // The button: a layer of its own (isolate) that clips the sweep
    "relative",
    "isolate",
    "overflow-hidden",
    // The sweep: behind the text, a diagonal gradient from sand (to white
    // or black, by tone, below)
    "before:absolute",
    "before:inset-0",
    "before:-z-10",
    "before:bg-linear-to-br",
    "before:from-brand-sand",
    // Starts outside the bottom left corner, slides in on hover
    "before:-translate-x-full",
    "before:translate-y-full",
    "hover:before:translate-x-0",
    "hover:before:translate-y-0",
    "before:transition-transform",
    "before:duration-300",
    "before:ease-out",
    "motion-reduce:before:transition-none",
    // On hover: a thin ring
    "hover:ring-1",
  ];
  const sweepClasses = [
    ...sweepShared,
    "before:to-brand-white",
    // On hover: black text and icon, a black ring
    "hover:text-brand-black",
    "hover:ring-brand-black",
  ];
  const lightSweepClasses = [
    ...sweepShared,
    "before:to-brand-black",
    // Reaches black at 80%, not at the far corner, so the white text stays
    // readable where it crosses the sand corner (at least 4.5:1).
    "before:to-80%",
    // On hover: white text and icon, a white ring
    "hover:text-brand-white",
    "hover:ring-brand-white",
  ];
  // The colours of one tone's sweep, which the other tone must not have.
  const darkOnly = [
    "before:to-brand-white",
    "hover:text-brand-black",
    "hover:ring-brand-black",
  ];
  const lightOnly = [
    "before:to-brand-black",
    "before:to-80%",
    "hover:text-brand-white",
    "hover:ring-brand-white",
  ];

  it("sweeps a sand-to-white layer in on hover, with black text and a thin black ring (primary, dark tone)", () => {
    render(<Button onClick={() => {}}>TEST BUTTON</Button>);
    const classes = screen.getByRole("button", {
      name: "TEST BUTTON",
    }).classList;
    for (const name of sweepClasses) {
      expect(classes.contains(name), `missing class ${name}`).toBe(true);
    }
    // Black until hovered, and the old, barely visible hover is gone.
    expect(classes.contains("bg-brand-black")).toBe(true);
    expect(classes.contains("text-brand-white")).toBe(true);
    expect(classes.contains("hover:bg-brand-black/80")).toBe(false);
    for (const name of lightOnly) {
      expect(classes.contains(name), `light tone's ${name}`).toBe(false);
    }
  });

  it("sweeps on the black link button too", () => {
    render(<Button href="/en">TEST LINK</Button>);
    const classes = screen.getByRole("link", { name: "TEST LINK" }).classList;
    for (const name of sweepClasses) {
      expect(classes.contains(name), `missing class ${name}`).toBe(true);
    }
  });

  it.each(["a <button>", "a link"] as const)(
    "sweeps a sand-to-black layer in on hover, with white text and a thin white ring (primary, light tone): %s",
    (as) => {
      render(
        as === "a link" ? (
          <Button href="/en" tone="light">
            TEST LIGHT
          </Button>
        ) : (
          <Button onClick={() => {}} tone="light">
            TEST LIGHT
          </Button>
        ),
      );
      const classes = screen.getByText("TEST LIGHT").classList;
      for (const name of lightSweepClasses) {
        expect(classes.contains(name), `missing class ${name}`).toBe(true);
      }
      // Off-white until hovered, and the old sand hover is gone.
      expect(classes.contains("bg-brand-white/90")).toBe(true);
      expect(classes.contains("text-brand-black")).toBe(true);
      expect(classes.contains("hover:bg-brand-sand")).toBe(false);
      for (const name of darkOnly) {
        expect(classes.contains(name), `dark tone's ${name}`).toBe(false);
      }
    },
  );

  // FLU-125: with the attribute data-peek, a primary button shows its hover
  // look without a hover, for the chat launcher's looping peek on phones
  // (hover: doesn't work on touch screens). Same sweep, colours and ring.
  const peekShared = [
    "data-peek:before:translate-x-0",
    "data-peek:before:translate-y-0",
    "data-peek:ring-1",
  ];
  it.each([
    [
      "dark",
      ["data-peek:text-brand-black", "data-peek:ring-brand-black"],
      ["data-peek:text-brand-white", "data-peek:ring-brand-white"],
    ],
    [
      "light",
      ["data-peek:text-brand-white", "data-peek:ring-brand-white"],
      ["data-peek:text-brand-black", "data-peek:ring-brand-black"],
    ],
  ] as const)(
    "shows its hover look with data-peek, like hovering (primary, %s tone)",
    (tone, own, otherTone) => {
      render(
        <Button onClick={() => {}} tone={tone} data-peek="">
          TEST BUTTON
        </Button>,
      );
      const button = screen.getByRole("button", { name: "TEST BUTTON" });
      // The attribute reaches the <button>.
      expect(button.getAttribute("data-peek")).toBe("");
      for (const name of [...peekShared, ...own]) {
        expect(button.classList.contains(name), name).toBe(true);
      }
      for (const name of otherTone) {
        expect(button.classList.contains(name), name).toBe(false);
      }
    },
  );

  it("has no data-peek attribute unless it's given one", () => {
    render(<Button onClick={() => {}}>TEST BUTTON</Button>);
    expect(
      screen
        .getByRole("button", { name: "TEST BUTTON" })
        .hasAttribute("data-peek"),
    ).toBe(false);
  });

  // The secondary (outline) buttons keep their sand hover (BRAND.md).
  it.each([
    ["secondary", { variant: "secondary" }],
    ["secondary on dark backgrounds", { variant: "secondary", tone: "light" }],
  ] as const)("doesn't sweep: %s", (_, props) => {
    render(
      <Button onClick={() => {}} {...props}>
        TEST BUTTON
      </Button>,
    );
    const classes = screen.getByRole("button", {
      name: "TEST BUTTON",
    }).classList;
    expect(classes.contains("hover:bg-brand-sand")).toBe(true);
    expect(classes.contains("before:from-brand-sand")).toBe(false);
    expect(classes.contains("hover:ring-1")).toBe(false);
  });

  // Size and color changes (like the chat launcher shrinking from a pill to a
  // circle, or a hover) fade over 200ms, like the Header. Not for visitors
  // who asked their device for less motion.
  it("animates size and color changes, except with reduced motion", () => {
    render(<Button href="/en">Book</Button>);
    const classes = screen.getByRole("link", { name: "Book" }).classList;
    for (const name of [
      "transition-all",
      "duration-200",
      "motion-reduce:transition-none",
    ]) {
      expect(classes.contains(name), `missing class ${name}`).toBe(true);
    }
  });

  it("opens links to other websites (like Fitco) in a new tab", () => {
    render(<Button href="https://fitco.example.com">Book a class</Button>);
    const link = screen.getByRole("link", { name: "Book a class" });
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  // FLU-143: the Pricing page's buy buttons open Fitco in the same tab, so
  // the Back button returns to Flux.
  it("opens a link to another website in the same tab with newTab={false}", () => {
    render(
      <Button href="https://fitco.example.com" newTab={false}>
        Buy
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Buy" });
    expect(link.getAttribute("href")).toBe("https://fitco.example.com");
    expect(link.getAttribute("target")).toBeNull();
    expect(link.getAttribute("rel")).toBeNull();
  });

  it("opens links inside the site in the same tab", () => {
    render(<Button href="/en/policies">Studio policies</Button>);
    const link = screen.getByRole("link", { name: "Studio policies" });
    expect(link.getAttribute("target")).toBeNull();
  });

  // Without href it's a real <button>, for actions that stay on the page
  // (like opening the chat window, FLU-84).
  describe("without href", () => {
    it("renders a native button, not a link", () => {
      render(<Button onClick={() => {}}>Open chat</Button>);
      const button = screen.getByRole("button", { name: "Open chat" });
      expect(button.tagName).toBe("BUTTON");
      expect(button.getAttribute("type")).toBe("button");
      expect(screen.queryByRole("link")).toBeNull();
    });

    it("calls onClick when clicked", async () => {
      const onClick = vi.fn();
      render(<Button onClick={onClick}>Open chat</Button>);
      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: "Open chat" }));
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("can submit a form", () => {
      render(<Button type="submit">Send</Button>);
      const button = screen.getByRole("button", { name: "Send" });
      expect(button.getAttribute("type")).toBe("submit");
    });

    it("uses the same styles as the link version", () => {
      render(
        <Button onClick={() => {}} tone="light">
          Open chat
        </Button>,
      );
      const button = screen.getByRole("button", { name: "Open chat" });
      expect(button.className).toContain("rounded-full");
      expect(button.className).toContain("bg-brand-white/90");
      expect(button.className).toContain("text-brand-black");
    });

    it("passes aria-label and aria-expanded to the button", () => {
      render(
        <Button onClick={() => {}} aria-label="Open chat" aria-expanded>
          ?
        </Button>,
      );
      const button = screen.getByRole("button", { name: "Open chat" });
      expect(button.getAttribute("aria-expanded")).toBe("true");
    });

    // size "icon": a 56px circle with just an icon (like the chat launcher).
    // No side padding, so the icon sits in the middle; the same tones still work.
    // At least 56 × 56 rather than exactly: around one icon that's the 56px
    // circle, and the width can follow its content, so the chat launcher can
    // shrink into it smoothly instead of jumping.
    it("is a 56px circle with no side padding when size is icon", () => {
      render(
        <Button onClick={() => {}} size="icon" tone="light" aria-label="Chat">
          <svg aria-hidden="true" />
        </Button>,
      );
      const classes = screen.getByRole("button", { name: "Chat" }).classList;
      expect(classes.contains("min-w-14")).toBe(true);
      expect(classes.contains("min-h-14")).toBe(true);
      expect(classes.contains("size-14")).toBe(false); // a fixed width can't animate
      expect(classes.contains("rounded-full")).toBe(true);
      expect(classes.contains("px-6")).toBe(false);
      expect(classes.contains("bg-brand-white/90")).toBe(true);
    });

    it("forwards a ref to the button, so it can be focused", () => {
      const ref = createRef<HTMLButtonElement>();
      render(
        <Button onClick={() => {}} ref={ref}>
          Open chat
        </Button>,
      );
      expect(ref.current).toBe(
        screen.getByRole("button", { name: "Open chat" }),
      );
    });
  });
});
