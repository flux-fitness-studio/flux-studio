// The AI model Fluxbot answers with. One place, so the chat route
// (POST /api/chat) and the eval runner (scripts/eval-chat.ts, FLU-116) can't
// drift onto different models. The shortlist and how we pick are in
// docs/DECISIONS.md ("Chat model: test a shortlist of three").
export const CHAT_MODEL = "google/gemini-2.5-flash-lite";
