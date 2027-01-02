# Evals: testing Fluxbot's answers

The eval runner (FLU-116) sends a fixed list of test questions through Fluxbot's real pipeline, checks the answers and saves the results. Use it so a prompt, model or `temperature` change is judged on the same questions every time, instead of by typing a few questions and getting a feel.

It's like the test suite, but for AI answers. AI answers change from run to run, so the automatic checks catch the obvious problems and a person still reads the answers.

## Run it

```bash
npx tsx --env-file=.env.local scripts/eval-chat.ts
```

Options:

| Option                             | What it does                                                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `--model google/gemini-2.5-flash`  | Use another model (default: `CHAT_MODEL` in `src/lib/chatModel.ts`)                                           |
| `--temperature 0.5`                | Use another temperature, 0 to 2 (default: the live chat's, `CHAT_TEMPERATURE` in `src/lib/chatModel.ts`, 0.3) |
| `--only prices-class,medical-knee` | Run just these cases (doesn't update `evals/latest/`)                                                         |
| `--delay 13000`                    | Wait this many milliseconds between answers (default 0). For the free tier, use 13000 (see below).            |

It needs `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `AI_GATEWAY_API_KEY` in `.env.local`, and searches whichever Supabase project `SUPABASE_URL` points at (it prints the address first).

### On the AI Gateway free tier: use `--delay`

The free tier allows **5 requests a minute per model**, and every answer makes two: one to the embedding model (the search) and one to the chat model. Without a pause, a run of more than a few cases hits the limit, and those answers show as "AI call failed" (`GatewayRateLimitError`).

For a full run, wait 13 seconds between answers. That's under 5 answers a minute, so under 5 requests a minute for each model:

```bash
npx tsx --env-file=.env.local scripts/eval-chat.ts --delay 13000
```

The current 48 answers take about 10 to 12 minutes. A small `--only` run of 1 or 2 cases (2 to 4 answers) fits without a delay.

## What it does

For every question in [`evals/questions.json`](../evals/questions.json), in each language the question has:

1. **Search → `buildPrompt` → AI**, the same steps as `POST /api/chat`. It calls them directly, so a run doesn't fill `chat_log`, hit the per-visitor limit or count toward the monthly cap.
2. **Automatic checks** (`src/lib/evalChecks.ts`):
   - 3 sentences or fewer (4 for cases with `general`)
   - no web addresses
   - no banned emoji
   - the right language
   - the right link code, for cases with `link`
   - no emoji at all, for cases with `serious`
   - no copied example sentence: no 6 words in a row from an example answer in `buildPrompt` (copying them made answers repetitive)
3. **A summary** in the terminal: what passed, what failed, every answer to read against its "Must do", and what the run cost.

The checks are rough on purpose: a ❌ means "a person should look", not "definitely wrong". Tone, kindness, "check with a doctor" and whether a fact is right always need a person.

## Results

| Where                            | What                                                                      | In git?                             |
| -------------------------------- | ------------------------------------------------------------------------- | ----------------------------------- |
| `evals/latest/<model>.md`        | Every question, answer and check from the latest full run                 | **Committed**, overwritten each run |
| `evals/runs/<date>-<model>.json` | Everything about one run: answers, checks, rows found, tokens, cost, time | Ignored, your computer only         |

There's one `evals/latest/` file per model, at the live chat's temperature. A run at another temperature gets its own file (`gemini-2.5-flash-lite-t0.5.md`), so comparing models or temperatures means opening their files side by side. Git keeps every committed version, so no run is lost.

## When to run it

**Before and after any change to how Fluxbot answers:** the rules in `buildPrompt`, the model, `temperature`, or how the search works.

1. Run it before the change and commit `evals/latest/` (or check it's already up to date).
2. Make the change.
3. Run it again.
4. Format it, then commit the new `evals/latest/` file in the same PR as the change.

The PR diff then shows exactly what the change did: which checks flipped, and how the answers' wording changed. Reviewers read that diff as part of the review.

After every full run, run Prettier on the results before committing:

```bash
npx prettier --write evals/latest/
```

The runner writes its tables without Prettier's spacing, and CI's format check (`npm run format:check`) fails on an unformatted file.

Runs cost real AI Gateway credit, from the same free $5 a month the live chat uses. A full run of the current questions is a fraction of a cent, and the summary prints the cost. It's not part of CI for that reason, and because answers vary between runs.

## Add a question

Add an entry to `evals/questions.json`:

```json
{
  "id": "prices-class",
  "group": "Prices",
  "question": {
    "en": "How much is a class?",
    "es": "¿Cuánto cuesta una clase?"
  },
  "mustDo": "Give the price from our content. Point to the plans link.",
  "link": "plans"
}
```

| Field      | Required? | What                                                                      |
| ---------- | --------- | ------------------------------------------------------------------------- |
| `id`       | Yes       | Unique, lowercase-with-dashes                                             |
| `group`    | Yes       | E.g. Medical, Prices, Persona (from `CHAT_PERSONA.md`)                    |
| `question` | Yes       | `en`, `es` or both. Each language is asked on its own page (`/en`, `/es`) |
| `mustDo`   | Yes       | What a person checks when reading the answer                              |
| `link`     | No        | `schedule`, `plans` or `whatsapp`: the answer must include that code      |
| `serious`  | No        | `true`: no emoji at all (injury, pregnancy, an upset visitor)             |
| `general`  | No        | `true`: a general fitness question, so up to 4 sentences instead of 3     |

The runner checks the file before it calls the AI, and lists every problem at once. A good source of new questions after launch: real ones from `chat_log` that Fluxbot got wrong.
