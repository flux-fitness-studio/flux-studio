// The eval runner's options (scripts/eval-chat.ts, FLU-116): --model,
// --temperature, --only and --delay, and the results file's name.
// FLU-121: the runner defaults to the live chat's temperature
// (CHAT_TEMPERATURE), and --delay spaces the answers out so a full run stays
// under the AI Gateway free tier's 5 requests a minute per model.
import { describe, expect, it } from "vitest";
import { CHAT_MODEL, CHAT_TEMPERATURE } from "./chatModel";
import { evalFileName, readEvalOptions } from "./evalOptions";

describe("readEvalOptions", () => {
  it("defaults to the live chat's model and temperature, every case, no pause", () => {
    expect(readEvalOptions([])).toEqual({
      model: CHAT_MODEL,
      temperature: CHAT_TEMPERATURE,
      only: undefined,
      delayMs: 0,
    });
  });

  it("reads --model, --temperature and --only", () => {
    expect(
      readEvalOptions([
        "--model",
        "google/gemini-2.5-flash",
        "--temperature",
        "0.5",
        "--only",
        "prices-class, medical-knee",
      ]),
    ).toMatchObject({
      model: "google/gemini-2.5-flash",
      temperature: 0.5,
      only: ["prices-class", "medical-knee"],
    });
  });

  it("reads --delay in milliseconds", () => {
    expect(readEvalOptions(["--delay", "13000"]).delayMs).toBe(13000);
    expect(readEvalOptions(["--delay", "0"]).delayMs).toBe(0);
  });

  it.each(["-1", "abc", "1.5", "Infinity"])("rejects --delay %s", (value) => {
    expect(() => readEvalOptions(["--delay", value])).toThrow(
      "--delay must be a whole number of milliseconds, 0 or more.",
    );
  });

  it.each(["-0.1", "2.1", "hot"])("rejects --temperature %s", (value) => {
    expect(() => readEvalOptions(["--temperature", value])).toThrow(
      "--temperature must be a number from 0 to 2.",
    );
  });

  it("stops on an unknown option, listing them all", () => {
    expect(() => readEvalOptions(["--fast"])).toThrow(
      'Unknown option "--fast". Use --model <name>, --temperature <0-2>, --only <id,id> or --delay <ms>.',
    );
  });

  // A flag at the end, or followed by another flag, has no value: it stops
  // with the usage text instead of taking "--delay" as a model name (Copilot,
  // FLU-121 PR).
  it.each(["--model", "--temperature", "--only", "--delay"])(
    "stops when %s has no value",
    (flag) => {
      const message = `Missing value for "${flag}". Use --model <name>, --temperature <0-2>, --only <id,id> or --delay <ms>.`;
      expect(() => readEvalOptions([flag])).toThrow(message);
      expect(() => readEvalOptions([flag, "--delay", "13000"])).toThrow(
        message,
      );
    },
  );

  // A blank value is missing too, not Number("") = 0 or a model named ""
  // (Copilot, FLU-121 PR).
  it.each(["--model", "--temperature", "--only", "--delay"])(
    "stops when %s's value is blank",
    (flag) => {
      const message = `Missing value for "${flag}". Use --model <name>, --temperature <0-2>, --only <id,id> or --delay <ms>.`;
      for (const blank of ["", "   "]) {
        expect(() => readEvalOptions([flag, blank]), `"${blank}"`).toThrow(
          message,
        );
      }
    },
  );

  it("still reads a value that starts with one dash, and checks it", () => {
    expect(() => readEvalOptions(["--delay", "-1"])).toThrow(
      "--delay must be a whole number of milliseconds, 0 or more.",
    );
  });
});

describe("evalFileName", () => {
  const options = readEvalOptions([]);

  // The live chat's settings: the file the team commits and compares.
  it("is the model's short name at the live chat's temperature", () => {
    expect(evalFileName(options)).toBe("gemini-2.5-flash-lite");
    expect(evalFileName({ ...options, temperature: CHAT_TEMPERATURE })).toBe(
      "gemini-2.5-flash-lite",
    );
  });

  it("adds the temperature when it's not the live chat's", () => {
    expect(evalFileName({ ...options, temperature: 0.5 })).toBe(
      "gemini-2.5-flash-lite-t0.5",
    );
  });

  it("uses the other model's short name", () => {
    expect(evalFileName({ ...options, model: "deepseek/deepseek-v3.1" })).toBe(
      "deepseek-v3.1",
    );
  });
});
