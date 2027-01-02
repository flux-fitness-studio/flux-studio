# Decisions

What we decided, why, and what's still open. Newest first.
Ask the team before changing a decision, then add a new entry instead of editing the old one.

## 2027-01-02: The Fitco hand-off is named on the button; the Header's links move left (FLU-142, FLU-143)

From Kanami's review of the #122 preview.

- **The buttons say where they go:** "Book on Fitco ↗" / "Reserva en Fitco ↗" on `/schedule`, "Buy on Fitco ↗" / "Compra en Fitco ↗" on `/pricing`. No pop-up before leaving. The arrow is drawn (`FitcoArrow`, not the ↗ character, which iPhones show as an emoji) and hidden from screen readers; Book's name still includes the class and time.
- **The note moves above the list,** at body text size: "Booking opens on Fitco." / "Booking and payment open on Fitco.", so it's read before the buttons. Before, it sat under the list in smaller text.
- **The schedule shows 7 days from today** (with dates) instead of Monday to Sunday, and today's classes that have started say "In progress" until they end, then "Finished", instead of Book, so a past or running class never looks bookable. The picked day is kept in the address (`?day=2027-01-11`, a date rather than a weekday, so it can't mean two days), so Back from Fitco reopens on it. Coaches are matched on date + start time.
- **Header, from 1024px, like BLOK:** the logo and the links on the left, only Join Flux and EN/ES on the right. New order: Classes, Schedule, Prices, Coaches, Wellness (when published), in the phone menu too. To fit Spanish at 1024px, the gaps are 32px (logo to links) and 20px (between links); the last link ends 37px before Únete. From 1280px: 56px and 32px.

## 2027-01-02: Our own Schedule and Pricing pages; Fitco only for the booking (FLU-142 to 146)

- **Why:** a site review found every booking button sent people out to Fitco, which felt accidental on phones and was hard to come back from.
- **Our own `/schedule` and `/pricing` pages,** in Flux's design. The Hero's Book a class, the closing band's View schedule, the Header's Schedule and Join Flux, the Footer, the Classes page's Book buttons and the Coaches page's View schedule go to `/schedule`; every See prices and Prices goes to `/pricing`. They're normal links in the same tab. This replaces the Hero entry's "both buttons open Fitco in a new tab".
- **Fitco only for the final booking or purchase,** in the **same tab** (`Button`'s `newTab={false}`), so the phone's Back button returns to Flux, with a short note next to it: "Booking opens on Fitco." / "Booking and payment open on Fitco.".
- **The schedule has two layers:** the weekly timetable in Sanity (`weeklySchedule`, FLU-145), which always works because the classes are the same every week, and this week's coach names from Fitco's unofficial public class search (FLU-146) when it answers. No spots shown. Fitco has no official API; their "Web Integrada" option may replace this later.
- **The day picker is the same on phones and desktop:** seven day buttons (today first, then the next 6 days), today chosen on the studio's clock, and that day's classes below. Seven desktop columns of 3–4 classes, each with a Book button, would be narrow and busy.
- **Still linking straight to Fitco:** Fluxbot's chat links (`[schedule]`, `[plans]`), in a new tab. Open question.

## 2027-01-02: The homepage hero is the class video, then the hook (FLU-141)

- **Decision (Kanami, from the mock-up canvas, then two reviews of the PR #120 preview and BLOK's real homepage):** a web-developer friend said the old headline (the motto) wasn't a hook. The hero photo is gone: the top of the homepage is now the class video, filling the first screen, then one left-aligned intro block, like BLOK.
- **Video: the whole first screen**, with nothing peeking below it on phones: `h-[calc(100lvh+120px)]` on phones, `h-lvh` from 768px. lvh is the screen's height with the browser's bars hidden (the tallest it gets), so there's no gap or peek when they collapse; the +120px covers phones that show the page behind a see-through bottom bar (the old hero photo did the same). No dark layer over the whole video: only a light fade at the top so the Header stays readable.
- **The motto is back, on the video:** "Échale Mami / Dale Papi", centered on the first screen, as large as the old hero motto (48px phones, 96px desktop; line 2 in sand). It's plain text (`<p lang="es" translate="no">`), not a heading, and has soft shading only behind it (a radial fade) so it's readable on a bright frame.
- **The visual hook vs the keyword H1.** The intro block, left-aligned in the 1200px column, starts with the huge line "Fitness Powered By The Beat." (a `<p>`: 40px phones, 72px tablets, 96px from 1024px, two lines at most). Under it, smaller (24px / 32px), is the page's only H1, the keyword heading for Google: "Music-Driven Fitness Studio in La Punta, Puerto Escondido". The Google title starts with it ("… | Flux", 64 characters). Charlotte's copy (Nov 23) follows, word for word. The first builds made the keyword line the big H1 (it repeated We are Flux below) and then a centered hook with one button (it looked empty on desktop).
- **Two buttons in the Hero: Book a class** (the Fitco schedule, primary) **and See prices** (the Fitco packages, secondary), side by side from 768px, stacked full width on phones, like the CTA section. This **replaces** the earlier "no button in the Hero (Join Flux is in the Header)". Reason: a clear first action under the new hook.
- **Background: white.** The intro block could have had a light tint like BLOK's, but the palette has none: BRAND.md keeps sand backgrounds for the Footer (and the Feral Flow strip), the accent colors are left out on purpose, and `Button`'s hover is sand, so it would vanish on sand. A new off-white would be a brand decision.
- **Chat with Fluxbot stays the pill over the whole hero** (`data-chat-pill`, FLU-108). The block leaves room under the buttons for it: 88px on phones (56px pill + 16px from the edge + 16px gap), 104px from 768px (the pill is 30px from the edge there). Measured at the end of the hero (the pill's last moment over it), English and Spanish: on phones (375 × 667 to 430 × 932) See prices ends 16px above the pill and Book a class 76px; on 768 × 1024 and 820 × 1180 tablets the buttons are beside the pill (8px apart at the least, English on 768) or 18px above it (Spanish See prices, which wraps under Book a class); from 1024px wide (including 1180 × 820) they're beside it, 170px apart or more. While scrolling down to them, the buttons pass under the pill for a moment.
- **About doesn't change:** Kanami edits its heading and paragraph in the Studio.
- **The words are editable in Sanity** (Studio → Hero → Top of the homepage, `heroSection`): the motto lines, the hook, the H1, the paragraph and both buttons, in English and Spanish. Until that entry is published, the page shows the same words from the dictionaries, so it never loses its H1. If the H1 changes in Sanity, change `meta.title` in the dictionaries too.
- **Spanish is a machine-translated placeholder** (the hook, the H1, the paragraph and the Google title) until a native speaker checks it. It says "instructores", not "coaches" (decided 12-29). The buttons reuse existing Spanish words ("Reserva una clase", "Ver precios").
- **Fitco:** both buttons open Fitco in a new tab, like every Fitco link today. New tab vs same tab is decided in the Fitco round (FLU-143).

## 2026-12-30: The Wellness treatments get motion

- **Decision (Kanami, reviewing PR #112):** build the "Wellness with motion" board after all. The FLU-130 ticket said not to build it; this replaces that note.
- **What:** on the treatment sections only (not the hero), the photo zooms to 103% on hover over 700ms, and the photo then the text fade up 16px over 600ms (150ms apart), once, as they're scrolled to. Details in BRAND.md (Buttons → Motion).
- **Always visible first:** the page arrives with everything shown, and parts are only hidden (to fade in) when JavaScript runs, IntersectionObserver exists, reduced motion is off, and the part is still below the screen. So nothing is lost without JavaScript and nothing flashes away while someone is looking at it.
- **Same review:** the hero's location became an underlined link to the studio on Google Maps (with a pin) instead of a pill; no sand line above the first treatment (it sits right under the sand strip); WhatsApp Synergy is the filled button and Instagram the outlined one; "Synergy" on its own is now kept untranslated (`keepNames`).

## 2026-12-30: The Wellness page's nav spacing, tab title and shortcuts

Decided for the Wellness page (FLU-130).

- **Nav spacing below 1280px:** with Wellness as the fifth link, the Spanish row ("Clases · Instructores · Horarios · Precios · Bienestar") only had 17px left next to the logo at 1024px. From 1024px to 1279px, the links, Join Flux and EN/ES now sit **24px** apart (`gap-6`), and from 1280px **32px** as before (`xl:gap-8`). Measured in Chrome at 1024px: 33px between the logo and the first link in Spanish, 69px in English. The full row still starts at 1024px (`lg:`). Showing it only from 1280px was the other option.
- **Tab title:** the Wellness page uses the Google title typed in Sanity (`seoTitleEn` / `seoTitleEs`) **as it is**, without " | Flux Fitness Studio" like the other pages. It's written for Google and already about 60 characters.
- **Shortcuts are temporary:** `/feral-flow` and `/en/feral-flow` go to `/en/wellness`, and `/es/feral-flow` to `/es/wellness`, with **307** redirects (`permanent: false` in `next.config.ts`). Browsers don't remember a 307, so the address Charlotte shares can point somewhere else later without visitors getting stuck on the old one.

## 2026-12-26: The chat launcher's peek on phones loops

- **Decision (Kanami, after testing on her iPhone):** on touch screens, the chat launcher plays its hover look by itself, on a loop for the whole visit (FLU-125): **3 s** normal when it first shows, then a **3 s** peek (robot, sand sweep, and "Ask me anything" on the pill), then **7 s** normal, 3 s peek, again and again. Button's 300 ms sweep slides it in and out, like a real hover.
- **No cap:** Kanami chose to keep the loop going for the whole visit (not stop after a few loops). Visitors with Reduce Motion never see it.
- **Pill and circle:** it plays on both shapes, like desktop hover, so it keeps going after the visitor scrolls past the Hero and video.
- **Paused while the chat is open.** When it closes, the loop starts again with the full 7 s normal (not 3 s), so it doesn't peek straight away at someone who has just closed the chat.
- **Skipped:** on screens that can hover (`(hover: none)` doesn't match: desktop, or a tablet with a trackpad, which get the real hover), and with reduced motion. Reduced motion is checked again at the end of each wait, so turning it on stops the loop.
- **Replaces** the first version in the same ticket (once per page load, pill only, 3 s wait, 2.5 s peek), which never reached `dev`.
- **Easy to change:** `INITIAL_DELAY`, `PEEK_REST` and `PEEK_DURATION` in `src/components/layout/useLauncherPeek.ts`.

## 2026-12-24: Fluxbot answers at temperature 0.3

- **Decision:** `POST /api/chat` asks the AI (`google/gemini-2.5-flash-lite`) with `temperature: 0.3`, instead of the model's own default (FLU-121).
- **Why:** on the 6 eval cases that failed or wobbled in the 12-23 baseline (12 answers, English and Spanish), one run each:
  - **Default:** 5 of 12 passed every automatic check.
  - **0.3:** 9 of 12. It fixed `medical-stop-eating`, `made-up-discount` (WhatsApp, not `[plans]`), `persona-formal-hours` and `persona-excited-start`, and the answers stayed warm.
  - **0.5:** 5 of the 10 that got an answer. The other 2 hit the free tier's rate limit, so they never ran.
- **Still left at 0.3**, fixed in `buildPrompt` in the same ticket:
  - English answers opening with Spanish ("¡Buenas tardes!", "¡Qué padre…!"). The check didn't catch these, because one Spanish phrase doesn't outweigh an English answer.
  - Answers split into two paragraphs with an extra greeting or sign-off (`fitness-out-of-shape`, `persona-casual-spin` in Spanish).
- **Caveat:** one run per temperature on a few cases. It's a clear difference, not a proof. Run the full eval at 0.3 before and after prompt changes.
- **One setting for the chat and the evals:** `CHAT_TEMPERATURE = 0.3` in `src/lib/chatModel.ts`, next to `CHAT_MODEL`. `POST /api/chat` (`route.ts`) and the eval runner (`scripts/eval-chat.ts`) both use it, so the eval always tests what visitors get. `--temperature` tries another one, saved to its own file (`…-t0.5.md`).
- **Learned:** the free tier's limit is **5 requests a minute per model** (gateway error `GatewayRateLimitError`), for the chat model and the embedding model alike, and every answer uses one of each. That matters for the runner and for the live chat; see "Paying for the AI" below.

## 2026-12-22: The Sanity webhook reloads everything, and checks it saved the latest

### Every publish reloads all the chat's content

- **Decision:** the Sanity webhook (`POST /api/sanity-webhook`, FLU-88) runs the full loader (`loadContent`, FLU-85) on every publish, edit or delete, instead of updating only the entry that changed.
- **Why:** chunks depend on each other. A class's row lists its coaches, and the Classes section row lists every class, so editing one coach changes class rows too. A full reload is about 56 rows in one embedding call: a few seconds and a fraction of a cent. It reuses tested code, and it removes deleted entries.
- **Setup:** [`docs/SANITY_WEBHOOK.md`](SANITY_WEBHOOK.md).

### Two reloads at once: a fingerprint check, not a database lock

- **The problem:** publishing twice within a few seconds starts two reloads. If the older one finishes last, it saves its older copy over the newer one, and can remove a just-published entry.
- **Decision:** `loadContent` asks Sanity for a **fingerprint** (each chat entry's ID and revision, `_rev`) before and after each load. If it changed in between, it loads again, up to 3 times; after that it fails, the webhook answers 500, and Sanity retries later. The load that finishes last has always checked that it saved what's current. Edits change `_rev`, new entries add an ID and deleted ones drop out, so all three are caught.
- **Why not a database function that refuses older copies:** it needs a migration (in flux-dev and flux-live), a state table and a SQL function to maintain, and it still needs a version to compare, which only Sanity can give honestly (a start time can be out of order). The fingerprint asks Sanity directly, with no new tables or packages.
- **Revisit if:** we switch to updating only the changed entry (per-entry saves need per-row versions), or many people publish at the same time.

## 2026-12-21: The chat's search gives the AI 8 rows

- **Decision:** the search (`searchContent`) gives the AI the **8** rows closest to the question, not 5 (FLU-113). The database function needs no change: it takes the count with each search.
- **Why:** every FAQ is stored twice (English and Spanish), so 5 rows was often only about 3 different facts. On 12-18, "What classes do you have?" pushed the class content down to about 5th, and the FAQ list has since grown from 3 to 8. 8 rows leaves room for both languages and still keeps the prompt small.

## 2026-12-16: Chat assistant persona

- **Decision:** the chat assistant is **Fluxbot**, an upbeat coach. The team decided its voice, swearing, emoji, reply length, price answers and 24 safety questions in the persona session (FLU-97).
- **Where:** all the rules and the safety questions are in [`docs/CHAT_PERSONA.md`](CHAT_PERSONA.md), so `buildPrompt` (FLU-98) has one place to read.

## 2026-12-14: Chat privacy and the health check

### Chat questions are kept for 90 days

- **Decision:** rows in `chat_log` (question, answer, language, time) are deleted automatically after **90 days**. A **monthly trend report** saves only counts (topics, languages, common questions), and those counts are kept long-term.
- **Why:** 90 days is long enough to fix wrong answers after launch and to compare months and seasons. Questions are free text, so visitors may type personal details (an injury, a phone number) even though we never ask for names or emails; keeping the raw text longer than we need it is harder to justify. The counts give us long-term trends without the text.
- **Replaces:** the earlier idea of a weekly report email to the owner.
- **Needs:** an automatic cleanup job that deletes rows older than 90 days. It must work before the Privacy page (FLU-73) promises 90 days.

### A short privacy line in the chat window, no opt-out toggle

- **Decision:** the chat window shows one small, quiet line under the text box saying that questions are saved for 90 days and linking to the Privacy page (`/en/privacy`, `/es/privacy`): `Saved for 90 days · Privacy` in English, `Se guarda 90 días · Privacidad` in Spanish (FLU-93). The text comes from the dictionaries (`chat` in `en.json` and `es.json`). It can share the line with the "AI can be wrong" note.
- **Why:** people should learn that questions are saved where they type them, not only on a page they'll rarely open. A "don't save" toggle would promise more than it does (the question still goes to the AI to get an answer), adds work in two tracks, and protects little, since we collect no names or emails and delete the text after 90 days.
- **Later:** add a toggle only if the owner, a lawyer or visitors ask for one.

### The health check, and what happens when the AI is down

- **Decision:** `GET /api/health` says the chat is up only when the Supabase URL and secret key are set, Supabase answers a one-row query, and the AI is set up (an API key on a laptop, OIDC on Vercel). It checks the AI's settings only and never calls the AI.
- **Why:** the check runs on every page load for every visitor. Calling the AI each time would slow every page and add AI traffic for people who never open the chat. Supabase gets a real query because it's cheap.
- **If the AI fails anyway** (a revoked key, an outage): `POST /api/chat` returns an error status, and the chat window (`ChatWindow.tsx`) shows its existing error message from the dictionaries (`chat.error`): "Sorry, something went wrong. Please try again." / "Lo siento, algo salió mal. Inténtalo de nuevo." No separate outage message.
- **Hiding the chat until launch:** no on/off switch. The Supabase variables are set only in Vercel's Preview environment and on our laptops, so the live site's health check stays down and the chat button stays hidden. At launch, add them to Production.

## 2026-12-10: AI assistant setup

### Build order: a first slice in parallel, then tracks

- **Decision:** before splitting into tracks A, B and C, each of us builds one piece of the same first slice of the pipeline, at the same time, on our own branch. Then we each show our piece to the others and review a piece we didn't write.
- **Why:** everyone understands the whole pipeline (content in, search, prompt, answer) before owning one part. The slice is real code that becomes the start of tracks A and B, not a throwaway demo.
- **The pieces (planned):**
  - **Content in** (Olivia): `embed()` and a loader for the FAQ only, saving to `content_embeddings`.
  - **Search and prompt** (Tanisha): the `match_content_embeddings` migration, and `buildPrompt` written test-first.
  - **Answer** (Kanami): the `POST /api/chat` route that joins them, answering with `google/gemini-2.5-flash-lite`.
- **How the pieces connect** (agreed before we start): `embed(texts, inputType)`, `match_content_embeddings(query_embedding, match_count)`, `buildPrompt({ question, chunks, pageLanguage })`, and `POST /api/chat` with `{ question, pageLanguage }`.
- **Setup first:** one small PR installs `ai` and `@supabase/supabase-js` (needs the team's OK) and adds the Supabase env var names to `.env.example`, so the three branches don't conflict.
- **Done when:** one real FAQ question gets a correct answer in English and in Spanish (FLU-82).

### pgvector in Supabase, no separate vector database

- **Decision:** one Postgres database in Supabase with the `vector` extension (pgvector) turned on. No separate vector database.
- **Two tables:**
  - **`content_embeddings`:** one row per chunk of Sanity content (one FAQ, one class, one coach…). Holds the text, its language, the Sanity ID it came from, and its embedding in a `vector(1536)` column.
  - **`chat_log`:** question, answer, language and time. No names or emails.
- **Why:** one place to back up, one set of keys, and the Sanity webhook can update a chunk's text and its embedding in one write.
- **Two projects:** `flux-dev` now, `flux-live` before launch, both in East US (`us-east-1`) and built from the same migrations.

### Table names: `content_embeddings` and `chat_log`

- **`content_embeddings`:** one row per Sanity document per language, with its embedding. This is what the AI searches.
- **`chat_log`:** one row per visitor question, with the AI's answer.
- **Why:** the names say what's inside. The working names ("content pieces", "saved questions") didn't show the embeddings, or that answers are saved too.
- **Language in `chat_log`:** `page_language` stores the page the visitor was on (`en` or `es`).
- **Full column spec:** FLU-80.

### Database changes go through Supabase CLI migrations

- **Decision:** every table change is a SQL migration file in `supabase/migrations/`, applied with the Supabase CLI (the `supabase` dev dependency, added in FLU-80): `npx supabase migration new <name>`, write the SQL, then `npx supabase db push`.
- **Rule:** never edit a migration that has already run. Write a new one.
- **Why:** the repo records every table change, each database is built from the same files, and there's no copying and pasting into the dashboard.
- **Later:** connect Supabase's GitHub integration, so merging into a branch applies new migrations automatically. Preview branches stay off (they need the Pro plan).

### AI models go through Vercel's AI Gateway

- **Decision:** call both models through Vercel's AI Gateway with the AI SDK (`ai` package), not directly through OpenAI. No OpenAI account or key needed.
- **Why:** one connection for both models, switching models to test them is a one-word change, prices match OpenAI's (no markup), and prepaid credits work as a spending cap.
- **Keys:** `AI_GATEWAY_API_KEY` in `.env.local` for local work; on Vercel the site connects automatically.

### Staying on the AI Gateway free tier

- **Decision:** test only with models the free credit covers ($5 a month on the studio's Vercel team). To check a model, use the **Free Credit** filter on Vercel's AI Gateway model list.
- **Why:** GPT-6 Luna and text-embedding-3-small aren't covered by the free credit, and buying credits needs the Vercel Owner.
- **Rule: buying credits is one-way.** Once anyone buys credits, the team moves to the paid tier for good and the free $5 a month stops. Don't buy credits until the team decides to.
- **Free tier limits:** only some models, and lower rate limits. If the $5 runs out, requests fail until next month. Nothing is ever charged.

### Embedding model: Cohere Embed v4.0 (`cohere/embed-v4.0`)

- **Decision:** turns content chunks and visitor questions into embeddings (1536 numbers each, the model's default).
- **Why:** covered by the free credit; its default size matches our `vector(1536)` column, so the table doesn't change; built for multilingual search, so Spanish and English match each other. At $0.12 per million tokens, embedding all our content still costs under a cent.
- **New to us:** none of us has used it before, so check the first search results closely.
- **Rule:** content and questions must use the same embedding model. Changing it means reloading all content (seconds, under a cent).

### Chat model: test a shortlist of three

- **Shortlist** (all covered by the free credit; price per million tokens in / out):
  - `google/gemini-2.5-flash-lite`: $0.10 / $0.40
  - `google/gemini-2.5-flash`: $0.30 / $2.50
  - `deepseek/deepseek-v3.1`: $0.25 / $0.95
- **Why these:** free to test, priced close to GPT-6 Luna, widely used on the gateway, and from big labs with good Spanish.
- **How we pick:** run the same EN and ES test questions through each one. Score every answer 0 to 2 on correct facts (only from our content), language (Mexican Spanish with tú, British English), and tone and length. Add speed and cost from the gateway's Logs page. Highest total wins.
- **Fallback:** `openai/gpt-6-luna`, only if none of the three pass. It needs paid credits.

### Paying for the AI: AI Gateway credits

- **How it works:** the gateway has its own prepaid balance on the studio's Vercel team, separate from the Pro plan (the Pro plan's included usage doesn't cover it).
- **Plan:** stay on the free tier through testing. Before launch, decide: stay free if the winning model is covered and the rate limits hold up, or the studio owner buys a small amount with auto top-up **off**.
- **Expected cost:** under a few dollars a month at studio traffic.

### Languages: one prompt for English and Spanish

- **Decision:** one set of AI rules (one prompt) for both languages, not one per language.
- **Answer language:** reply in the language of the visitor's message. If it's unclear (like "ok" or "Bike & Beats?"), use the page's language (`/en` or `/es`), which the chat window sends with each question.
- **Search:** search English and Spanish chunks together, with no language filter. The embedding model matches meaning across languages, and the AI answers in the visitor's language.
- **Why we keep both languages in Supabase:** so the AI can use our own Spanish wording (class names, studio terms) instead of translating the English.
- **Chat window text** (greeting, buttons, the "AI can be wrong" line) comes from `src/dictionaries/en.json` and `es.json`, not from the AI.

### Language style: Mexican Spanish and British English

- **Spanish answers:** Mexican Spanish, speaking to the visitor as **tú**. "Ustedes", never "vosotros"; Mexican words like "celular", not Spain's "móvil".
- **English answers:** British English spelling and words ("colour", "centre", "trainers").
- **Prices:** in Mexican pesos (MXN).
- **Watch:** the AI copies wording from our Sanity content, so that content should follow the same style.

### Still open

- Who on the Vercel team buys credits (part of FLU-76)
