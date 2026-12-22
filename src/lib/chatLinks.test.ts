// Unit tests for the link codes in Fluxbot's answers (FLU-115): splitting an
// answer into text and codes, and where each code links to.
import { describe, expect, it } from "vitest";
import { linkHref, splitAnswer, whatsappUrlFor } from "./chatLinks";
import { fitcoPackagesUrl, fitcoScheduleUrl } from "./site";

describe("splitAnswer", () => {
  it("splits an answer into text and link codes, in order", () => {
    expect(splitAnswer("Book on our [schedule]!")).toEqual([
      { type: "text", text: "Book on our " },
      { type: "link", key: "schedule" },
      { type: "text", text: "!" },
    ]);
  });

  it("finds every code in one answer", () => {
    expect(
      splitAnswer("[schedule], [plans] and [whatsapp]").map((part) =>
        part.type === "link" ? part.key : part.text,
      ),
    ).toEqual(["schedule", ", ", "plans", " and ", "whatsapp"]);
  });

  it("finds codes whatever their case", () => {
    expect(splitAnswer("See our [Schedule]")).toEqual([
      { type: "text", text: "See our " },
      { type: "link", key: "schedule" },
    ]);
  });

  it("leaves an answer with no codes as one piece of text", () => {
    expect(splitAnswer("Yes, we do!")).toEqual([
      { type: "text", text: "Yes, we do!" },
    ]);
  });

  it("leaves brackets that aren't our codes as text", () => {
    expect(splitAnswer("See [prices] or [1]")).toEqual([
      { type: "text", text: "See [prices] or [1]" },
    ]);
  });

  it("gives nothing for an empty answer", () => {
    expect(splitAnswer("")).toEqual([]);
  });
});

describe("whatsappUrlFor", () => {
  it("builds a wa.me link from the phone's digits only", () => {
    expect(whatsappUrlFor("+52 954 127 3792")).toBe(
      "https://wa.me/529541273792",
    );
  });
});

describe("linkHref", () => {
  it("links schedule and plans to Fitco", () => {
    expect(linkHref("schedule", null)).toBe(fitcoScheduleUrl);
    expect(linkHref("plans", null)).toBe(fitcoPackagesUrl);
  });

  it("links whatsapp to the studio's WhatsApp link", () => {
    expect(linkHref("whatsapp", "https://wa.me/521112223333")).toBe(
      "https://wa.me/521112223333",
    );
  });

  it("gives null for whatsapp when there's no link", () => {
    expect(linkHref("whatsapp", null)).toBeNull();
    expect(linkHref("whatsapp", undefined)).toBeNull();
  });
});
