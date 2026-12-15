// usageLimits: the per-visitor limit and the monthly spending cap (FLU-87).
// POST /api/chat calls checkLimits() before the AI and recordSpend() after it.
// The counting happens in Supabase (use_question, add_ai_spend), so two
// questions at the same moment can't both slip past the limit.

import type { SupabaseClient } from "@supabase/supabase-js";

export const QUESTIONS_PER_HOUR = 20;
export const MONTHLY_CAP_USD = 4;
// Requests with no visitor ID share this one group.
export const UNKNOWN_VISITOR = "unknown";

export type LimitResult =
  | { allowed: true }
  | { allowed: false; reason: "visitor_limit" | "monthly_cap" };

// What the chat window shows when a limit is hit.
export const LIMIT_MESSAGES = {
  en: {
    visitor_limit:
      "You've asked a lot of questions in a short time. Please try again in a little while.",
    monthly_cap:
      "The assistant is taking a break right now. For class times and prices, check Fitco or message the studio.",
  },
  es: {
    visitor_limit:
      "Has hecho muchas preguntas en poco tiempo. Intenta de nuevo en un rato.",
    monthly_cap:
      "El asistente está en pausa por ahora. Para horarios y precios, revisa Fitco o escríbele al estudio.",
  },
} as const;

// Before the AI: is this question allowed?
export async function checkLimits(
  supabase: SupabaseClient,
  visitorId: string | undefined,
): Promise<LimitResult> {
  // 1. Monthly cap first, so a refused question isn't counted.
  const monthStart = new Date().toISOString().slice(0, 7) + "-01"; // e.g. 2026-12-01
  const { data: spend, error: spendError } = await supabase
    .from("ai_spend_monthly")
    .select("spent_usd")
    .eq("month_start", monthStart)
    .maybeSingle();
  if (spendError) throw spendError;
  if (spend && Number(spend.spent_usd) >= MONTHLY_CAP_USD) {
    return { allowed: false, reason: "monthly_cap" };
  }

  // 2. Per-visitor limit: the bouncer checks and counts in one step.
  const { data: allowed, error } = await supabase.rpc("use_question", {
    p_visitor_id: visitorId || UNKNOWN_VISITOR,
    p_limit: QUESTIONS_PER_HOUR,
  });
  if (error) throw error;
  if (!allowed) return { allowed: false, reason: "visitor_limit" };

  return { allowed: true };
}

// After the AI: add what this answer cost to the month's total.
export async function recordSpend(
  supabase: SupabaseClient,
  costUsd: number,
): Promise<void> {
  const { error } = await supabase.rpc("add_ai_spend", { p_cost_usd: costUsd });
  if (error) throw error;
}
