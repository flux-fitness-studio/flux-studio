// Unit tests for the Button component covering label rendering, href forwarding,
// primary/secondary variants, dark/light tones, and internal vs. external link behavior.
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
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

  it("uses a sand hover and white focus ring on dark backgrounds", () => {
    render(
      <Button href="/en" tone="light">
        Book a class
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Book a class" });
    expect(link.className).toContain("hover:bg-brand-sand");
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

  it("opens links to other websites (like Fitco) in a new tab", () => {
    render(<Button href="https://fitco.example.com">Book a class</Button>);
    const link = screen.getByRole("link", { name: "Book a class" });
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("opens links inside the site in the same tab", () => {
    render(<Button href="/en/policies">Studio policies</Button>);
    const link = screen.getByRole("link", { name: "Studio policies" });
    expect(link.getAttribute("target")).toBeNull();
  });
});
