// The AI model Fluxbot answers with. One place, so the chat route
// (POST /api/chat) and the eval runner (scripts/eval-chat.ts, FLU-116) can't
// drift onto different models. The shortlist and how we pick are in
// docs/DECISIONS.md ("Chat model: test a shortlist of three").
export const CHAT_MODEL = "google/gemini-2.5-flash-lite";

// How much the AI's wording varies (0 to 2; the model's own default is
// higher). 0.3 passed the most eval checks (FLU-121, docs/DECISIONS.md
// 2026-12-24). The chat route and the eval runner both use it.
export const CHAT_TEMPERATURE = 0.3;
