// The eval runner's options (scripts/eval-chat.ts, FLU-116), read from the
// command line, and the name its results files get. Here rather than in the
// script so they can be tested (the script runs as soon as it's loaded).
//
//   --model google/gemini-2.5-flash   another model (default: CHAT_MODEL)
//   --temperature 0.5                 another temperature, 0 to 2
//                                     (default: CHAT_TEMPERATURE, the live chat's)
//   --only prices-class,medical-knee  just these cases
//   --delay 13000                     wait this many milliseconds between
//                                     answers (default 0)
//
// --delay is for the AI Gateway free tier: 5 requests a minute per model, and
// every answer makes one embedding call and one chat call. 13000 (13 s) keeps
// a full run under it (FLU-121).
// How to use them: docs/EVALS.md. Tests: evalOptions.test.ts
import { CHAT_MODEL, CHAT_TEMPERATURE } from "./chatModel";

export type EvalOptions = {
  model: string;
  temperature: number;
  only: string[] | undefined; // undefined: every case
  delayMs: number; // the pause between answers
};

const USAGE =
  "Use --model <name>, --temperature <0-2>, --only <id,id> or --delay <ms>.";

// Every option takes a value.
const FLAGS = ["--model", "--temperature", "--only", "--delay"];

// Anything unknown, or a flag without its value (at the end, blank, or
// followed by another flag: "--model --delay"), stops with the usage text.
export function readEvalOptions(args: string[]): EvalOptions {
  const options: EvalOptions = {
    model: CHAT_MODEL,
    temperature: CHAT_TEMPERATURE,
    only: undefined,
    delayMs: 0,
  };
  for (let i = 0; i < args.length; i += 1) {
    const flag = args[i];
    // Typed as possibly missing: past the end of args there's nothing.
    const value: string | undefined = args[i + 1];
    if (!FLAGS.includes(flag)) {
      throw new Error(`Unknown option "${flag}". ${USAGE}`);
    }
    if (value === undefined || value.trim() === "" || value.startsWith("--")) {
      throw new Error(`Missing value for "${flag}". ${USAGE}`);
    }
    // From here on, value is a real string.
    if (flag === "--model") {
      options.model = value;
    } else if (flag === "--temperature") {
      const temperature = Number(value);
      if (!Number.isFinite(temperature) || temperature < 0 || temperature > 2) {
        throw new Error("--temperature must be a number from 0 to 2.");
      }
      options.temperature = temperature;
    } else if (flag === "--only") {
      options.only = value
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean);
    } else if (flag === "--delay") {
      const delayMs = Number(value);
      if (!Number.isInteger(delayMs) || delayMs < 0) {
        throw new Error(
          "--delay must be a whole number of milliseconds, 0 or more.",
        );
      }
      options.delayMs = delayMs;
    }
    i += 1;
  }
  return options;
}

// "google/gemini-2.5-flash-lite" → "gemini-2.5-flash-lite". At any other
// temperature than the live chat's, it's added: "gemini-2.5-flash-lite-t0.5".
// So the live chat's settings always update the same committed file.
export function evalFileName(
  options: Pick<EvalOptions, "model" | "temperature">,
): string {
  const model = options.model.split("/").pop() ?? options.model;
  return options.temperature === CHAT_TEMPERATURE
    ? model
    : `${model}-t${options.temperature}`;
}
