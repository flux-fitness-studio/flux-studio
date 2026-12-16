import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  checkLimits,
  estimateCostUsd,
  recordSpend,
  MONTHLY_CAP_USD,
  QUESTIONS_PER_HOUR,
  UNKNOWN_VISITOR,
} from "./usageLimits";

// A pretend Supabase: we choose what the month has spent and what the bouncer says.
function fakeSupabase({ spentUsd = 0, bouncerSays = true } = {}) {
  const rpc = vi.fn(async (name: string) =>
    name === "use_question"
      ? { data: bouncerSays, error: null }
      : { data: null, error: null },
  );
  const from = vi.fn(() => ({
    select: () => ({
      eq: () => ({
        maybeSingle: async () => ({
          data: spentUsd ? { spent_usd: spentUsd } : null,
          error: null,
        }),
      }),
    }),
  }));
  return { supabase: { rpc, from } as unknown as SupabaseClient, rpc };
}

describe("checkLimits", () => {
  it("allows a question when under both limits", async () => {
    const { supabase } = fakeSupabase();
    expect(await checkLimits(supabase, "visitor-1")).toEqual({ allowed: true });
  });

  it("refuses when the visitor is over the hourly limit", async () => {
    const { supabase } = fakeSupabase({ bouncerSays: false });
    expect(await checkLimits(supabase, "visitor-1")).toEqual({
      allowed: false,
      reason: "visitor_limit",
    });
  });

  it("refuses at the monthly cap without counting the question", async () => {
    const { supabase, rpc } = fakeSupabase({ spentUsd: MONTHLY_CAP_USD });
    expect(await checkLimits(supabase, "visitor-1")).toEqual({
      allowed: false,
      reason: "monthly_cap",
    });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("asks the bouncer with the visitor's ID and the hourly limit", async () => {
    const { supabase, rpc } = fakeSupabase();
    await checkLimits(supabase, "visitor-1");
    expect(rpc).toHaveBeenCalledWith("use_question", {
      p_visitor_id: "visitor-1",
      p_limit: QUESTIONS_PER_HOUR,
    });
  });

  it("puts a request with no visitor ID in the shared unknown group", async () => {
    const { supabase, rpc } = fakeSupabase();
    await checkLimits(supabase, undefined);
    expect(rpc).toHaveBeenCalledWith("use_question", {
      p_visitor_id: UNKNOWN_VISITOR,
      p_limit: QUESTIONS_PER_HOUR,
    });
  });
});

describe("recordSpend", () => {
  it("adds the answer's cost to the month's total", async () => {
    const { supabase, rpc } = fakeSupabase();
    await recordSpend(supabase, 0.0004);
    expect(rpc).toHaveBeenCalledWith("add_ai_spend", { p_cost_usd: 0.0004 });
  });
});

describe("estimateCostUsd", () => {
  it("prices tokens with the model's per-million rates", () => {
    // gemini-2.5-flash-lite: $0.10 in, $0.40 out per million tokens
    expect(
      estimateCostUsd("google/gemini-2.5-flash-lite", {
        inputTokens: 1_000_000,
        outputTokens: 1_000_000,
      }),
    ).toBeCloseTo(0.5);
  });

  it("uses the most expensive price for an unknown model", () => {
    expect(
      estimateCostUsd("some/new-model", {
        inputTokens: 1_000_000,
        outputTokens: 0,
      }),
    ).toBeCloseTo(0.3);
  });

  it("treats missing token counts as zero", () => {
    expect(estimateCostUsd("google/gemini-2.5-flash-lite", {})).toBe(0);
  });
});
