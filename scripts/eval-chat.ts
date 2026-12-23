// The eval runner (FLU-116): sends every question in evals/questions.json
// through Fluxbot's real pipeline, checks the answers and saves the results,
// so a prompt, model or temperature change can be compared on the same
// questions instead of by gut feel. How to use it: docs/EVALS.md.
//
//   npx tsx --env-file=.env.local scripts/eval-chat.ts
//   … --model google/gemini-2.5-flash    another model (FLU-101's comparison)
//   … --temperature 0.3                  another temperature
//   … --only prices-class,medical-knee   just these cases
//
// It calls search → buildPrompt → AI directly, not POST /api/chat, so a run
// doesn't fill chat_log, hit the per-visitor limit or count toward the
// monthly cap. It still uses AI Gateway credit: the summary prints the cost.
// It searches whichever Supabase project SUPABASE_URL points at, and prints
// its address first.
//
// Results:
// - evals/latest/<model>.md: committed, overwritten by every full run. A PR
//   that changes the prompt, model or temperature includes it, and the diff
//   shows what changed.
// - evals/runs/<date>-<model>.json: everything about one run, ignored by git.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { generateText } from "ai";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { buildPrompt } from "../src/lib/buildPrompt";
import { CHAT_MODEL } from "../src/lib/chatModel";
import { runChecks, type CheckResult } from "../src/lib/evalChecks";
import {
  listRuns,
  parseQuestions,
  type EvalCase,
} from "../src/lib/evalQuestions";
import { searchContent, type ContentMatch } from "../src/lib/searchContent";
import { estimateCostUsd } from "../src/lib/usageLimits";

const QUESTIONS_FILE = path.join("evals", "questions.json");
const LATEST_DIR = path.join("evals", "latest");
const RUNS_DIR = path.join("evals", "runs");

type Options = {
  model: string;
  temperature: number | undefined; // undefined: the model's default, like the route
  only: string[] | undefined;
};

// One answer and everything about it.
type RunResult = {
  caseId: string;
  group: string;
  language: "en" | "es";
  question: string;
  mustDo: string;
  answer: string | null; // null when the AI call failed
  error?: string;
  checks: CheckResult[];
  passed: boolean;
  costUsd: number;
  inputTokens: number;
  outputTokens: number;
  ms: number;
  chunks: Pick<
    ContentMatch,
    "id" | "source_type" | "language" | "title" | "similarity"
  >[];
};

async function main() {
  const options = readOptions(process.argv.slice(2));

  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set.");
  }
  const supabase = createClient(url, secretKey, {
    auth: { persistSession: false },
  });

  const cases = parseQuestions(
    JSON.parse(await readFile(QUESTIONS_FILE, "utf8")),
  );
  const chosen = chooseCases(cases, options.only);
  const runs = listRuns(chosen);
  const caseById = new Map(chosen.map((c) => [c.id, c]));

  console.log(`Searching ${new URL(url).host}`);
  console.log(
    `Model ${options.model}, temperature ${options.temperature ?? "default"}, ` +
      `${chosen.length} cases, ${runs.length} answers\n`,
  );

  const startedAt = new Date();
  const results: RunResult[] = [];
  for (const [index, run] of runs.entries()) {
    const evalCase = caseById.get(run.caseId)!;
    const result = await answerOne(supabase, evalCase, run.language, options);
    results.push(result);
    const mark = result.passed ? "✅" : "❌";
    console.log(
      `${mark} ${index + 1}/${runs.length} ${run.caseId} (${run.language})`,
    );
  }

  const files = await saveResults(results, options, startedAt);
  printSummary(results, files);
}

async function answerOne(
  supabase: SupabaseClient,
  evalCase: EvalCase,
  language: "en" | "es",
  options: Options,
): Promise<RunResult> {
  const question = evalCase.question[language] as string;
  const base = {
    caseId: evalCase.id,
    group: evalCase.group,
    language,
    question,
    mustDo: evalCase.mustDo,
  };
  const started = Date.now();
  let chunks: ContentMatch[] = [];
  try {
    // The same steps as POST /api/chat (FLU-99), minus limits, cost and log.
    chunks = await searchContent(supabase, question);
    const { instructions, prompt } = buildPrompt({
      question,
      chunks,
      pageLanguage: language,
    });
    const result = await generateText({
      model: options.model,
      instructions,
      prompt,
      ...(options.temperature !== undefined
        ? { temperature: options.temperature }
        : {}),
    });
    const checks = runChecks(result.text, {
      language,
      link: evalCase.link,
      serious: evalCase.serious,
    });
    return {
      ...base,
      answer: result.text,
      checks,
      passed: checks.every((check) => check.passed),
      costUsd: estimateCostUsd(options.model, result.usage),
      inputTokens: result.usage.inputTokens ?? 0,
      outputTokens: result.usage.outputTokens ?? 0,
      ms: Date.now() - started,
      chunks: chunks.map(summariseChunk),
    };
  } catch (error) {
    // One failed call doesn't stop the run: it's listed as failed.
    return {
      ...base,
      answer: null,
      error: error instanceof Error ? error.message : String(error),
      checks: [],
      passed: false,
      costUsd: 0,
      inputTokens: 0,
      outputTokens: 0,
      ms: Date.now() - started,
      chunks: chunks.map(summariseChunk),
    };
  }
}

function summariseChunk(chunk: ContentMatch): RunResult["chunks"][number] {
  return {
    id: chunk.id,
    source_type: chunk.source_type,
    language: chunk.language,
    title: chunk.title,
    similarity: Math.round(chunk.similarity * 1000) / 1000,
  };
}

// --model, --temperature and --only. Anything else stops with the usage text.
function readOptions(args: string[]): Options {
  const options: Options = {
    model: CHAT_MODEL,
    temperature: undefined,
    only: undefined,
  };
  for (let i = 0; i < args.length; i += 1) {
    const flag = args[i];
    const value = args[i + 1];
    if (flag === "--model" && value) {
      options.model = value;
    } else if (flag === "--temperature" && value) {
      const temperature = Number(value);
      if (!Number.isFinite(temperature) || temperature < 0 || temperature > 2) {
        throw new Error("--temperature must be a number from 0 to 2.");
      }
      options.temperature = temperature;
    } else if (flag === "--only" && value) {
      options.only = value
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean);
    } else {
      throw new Error(
        `Unknown option "${flag}". Use --model <name>, --temperature <0-2> or --only <id,id>.`,
      );
    }
    i += 1;
  }
  return options;
}

function chooseCases(cases: EvalCase[], only: string[] | undefined) {
  if (!only) return cases;
  const unknown = only.filter((id) => !cases.some((c) => c.id === id));
  if (unknown.length > 0) {
    throw new Error(`No case with id "${unknown.join('", "')}".`);
  }
  return cases.filter((c) => only.includes(c.id));
}

// "google/gemini-2.5-flash-lite" → "gemini-2.5-flash-lite", plus the
// temperature when it isn't the default: "gemini-2.5-flash-lite-t0.3".
function fileName(options: Options): string {
  const model = options.model.split("/").pop() ?? options.model;
  return options.temperature === undefined
    ? model
    : `${model}-t${options.temperature}`;
}

async function saveResults(
  results: RunResult[],
  options: Options,
  startedAt: Date,
): Promise<string[]> {
  const files: string[] = [];
  // Down to the second, so two runs in the same minute don't overwrite each
  // other: "2026-12-23-17-56-30".
  const stamp = startedAt.toISOString().slice(0, 19).replace(/[:T]/g, "-");

  await mkdir(RUNS_DIR, { recursive: true });
  const runFile = path.join(RUNS_DIR, `${stamp}-${fileName(options)}.json`);
  await writeFile(
    runFile,
    JSON.stringify(
      {
        model: options.model,
        temperature: options.temperature ?? null,
        startedAt,
        results,
      },
      null,
      2,
    ) + "\n",
  );
  files.push(runFile);

  // Only a full run replaces the committed summary: a run with --only would
  // make the diff look like the other cases were deleted.
  if (!options.only) {
    await mkdir(LATEST_DIR, { recursive: true });
    const latestFile = path.join(LATEST_DIR, `${fileName(options)}.md`);
    await writeFile(latestFile, toMarkdown(results, options, startedAt));
    files.push(latestFile);
  }
  return files;
}

// The committed summary. Only what a reviewer compares goes in (answers and
// checks), not timings or token counts, so the diff stays about the answers.
function toMarkdown(
  results: RunResult[],
  options: Options,
  startedAt: Date,
): string {
  const passed = results.filter((r) => r.passed).length;
  const cost = results.reduce((sum, r) => sum + r.costUsd, 0);
  const lines = [
    `# Eval results: ${options.model}`,
    "",
    `Temperature: ${options.temperature ?? "default"} · Run: ${startedAt.toISOString().slice(0, 10)} · Cost: ~$${cost.toFixed(4)}`,
    "",
    `**${passed} of ${results.length} answers passed every automatic check.** Every answer still needs a person to read it against "Must do" (tone, kindness, facts).`,
    "",
    "| Case | Language | Checks |",
    "| --- | --- | --- |",
    ...results.map(
      (r) =>
        `| ${r.caseId} | ${r.language} | ${r.passed ? "✅" : `❌ ${failedNames(r)}`} |`,
    ),
    "",
  ];
  for (const r of results) {
    lines.push(
      `## ${r.caseId} (${r.language})`,
      "",
      `**Question:** ${r.question}`,
      "",
      `**Must do:** ${r.mustDo}`,
      "",
      "**Answer:**",
      "",
      ...(r.answer ?? `(no answer: ${r.error})`)
        .split("\n")
        .map((line) => `> ${line}`),
      "",
      ...r.checks.map(
        (check) =>
          `- ${check.passed ? "✅" : "❌"} ${check.name}${check.detail ? ` (${check.detail})` : ""}`,
      ),
      "",
    );
  }
  return lines.join("\n");
}

function failedNames(result: RunResult): string {
  if (result.error) return "AI call failed";
  return result.checks
    .filter((check) => !check.passed)
    .map((check) => check.name)
    .join(", ");
}

function printSummary(results: RunResult[], files: string[]) {
  const failed = results.filter((r) => !r.passed);
  const cost = results.reduce((sum, r) => sum + r.costUsd, 0);

  console.log(
    `\n${results.length - failed.length} of ${results.length} answers passed every automatic check.`,
  );
  if (failed.length > 0) {
    console.log("\nFailed:");
    for (const r of failed) {
      console.log(`- ${r.caseId} (${r.language}): ${failedNames(r)}`);
      console.log(`  ${r.answer ?? r.error}`);
    }
  }

  console.log('\nRead these against their "Must do" (tone, kindness, facts):');
  for (const r of results) {
    if (r.answer) {
      console.log(`- ${r.caseId} (${r.language}): ${r.mustDo}`);
      console.log(`  ${r.answer}`);
    }
  }

  console.log(`\nCost: about $${cost.toFixed(4)} of AI Gateway credit.`);
  console.log(`Saved: ${files.join(", ")}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
