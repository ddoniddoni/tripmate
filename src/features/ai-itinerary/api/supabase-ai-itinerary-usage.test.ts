import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createSupabaseAdminClient: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("@/shared/api/supabase/admin", () => ({
  createSupabaseAdminClient: mocks.createSupabaseAdminClient,
}));

import {
  AiItineraryUsageLimitError,
  getAiItineraryUsageLimitMessage,
  reserveAiItineraryUsage,
} from "@/features/ai-itinerary/api/supabase-ai-itinerary-usage";

const userId = "5d0c3a3e-2f3b-4c8f-9a51-0f1d2c3b4a5e";

function usageRow(overrides: Record<string, unknown> = {}) {
  return {
    allowed: true,
    daily_used: 1,
    limit_reason: null,
    monthly_used: 1,
    user_daily_used: 1,
    ...overrides,
  };
}

describe("reserveAiItineraryUsage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("AI_ITINERARY_DAILY_LIMIT", undefined);
    vi.stubEnv("AI_ITINERARY_MONTHLY_LIMIT", undefined);
    vi.stubEnv("AI_ITINERARY_USER_DAILY_LIMIT", undefined);
    mocks.createSupabaseAdminClient.mockReturnValue({ rpc: mocks.rpc });
    mocks.rpc.mockResolvedValue({ data: [usageRow()], error: null });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("reserves one request for the user against the default limits", async () => {
    await expect(reserveAiItineraryUsage(userId)).resolves.toEqual({ allowed: true });

    expect(mocks.rpc).toHaveBeenCalledWith("reserve_ai_itinerary_usage", {
      p_daily_limit: 50,
      p_monthly_limit: 500,
      p_user_daily_limit: 5,
      p_user_id: userId,
    });
  });

  it.each(["user_daily", "global_daily", "global_monthly"] as const)(
    "reports a %s refusal with the user's daily limit",
    async (reason) => {
      vi.stubEnv("AI_ITINERARY_USER_DAILY_LIMIT", "3");
      mocks.rpc.mockResolvedValue({
        data: [usageRow({ allowed: false, limit_reason: reason, user_daily_used: 3 })],
        error: null,
      });

      await expect(reserveAiItineraryUsage(userId)).resolves.toEqual({
        allowed: false,
        reason,
        userDailyLimit: 3,
      });
    },
  );

  it("fails closed when usage cannot be recorded", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "database unavailable" } });

    await expect(reserveAiItineraryUsage(userId)).rejects.toEqual(
      expect.objectContaining<Partial<AiItineraryUsageLimitError>>({ kind: "storage" }),
    );
  });

  it.each([
    ["an empty result", []],
    ["a malformed row", [{ allowed: "yes" }]],
    ["an unknown reason", [usageRow({ allowed: false, limit_reason: "weekly" })]],
    ["a refusal without a reason", [usageRow({ allowed: false })]],
  ])("rejects %s from the database", async (_label, data) => {
    mocks.rpc.mockResolvedValue({ data, error: null });

    await expect(reserveAiItineraryUsage(userId)).rejects.toEqual(
      expect.objectContaining<Partial<AiItineraryUsageLimitError>>({ kind: "response" }),
    );
  });

  it("refuses to reserve with an invalid limit configuration", async () => {
    vi.stubEnv("AI_ITINERARY_DAILY_LIMIT", "0");

    await expect(reserveAiItineraryUsage(userId)).rejects.toEqual(
      expect.objectContaining<Partial<AiItineraryUsageLimitError>>({ kind: "configuration" }),
    );
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});

describe("getAiItineraryUsageLimitMessage", () => {
  it("tells the traveler their own daily limit and when to retry", () => {
    expect(
      getAiItineraryUsageLimitMessage({ allowed: false, reason: "user_daily", userDailyLimit: 5 }),
    ).toBe("AI 동선 초안은 하루 5번까지 만들 수 있어요. 내일 다시 시도해 주세요.");
  });

  it("explains shared limits without blaming the traveler", () => {
    expect(
      getAiItineraryUsageLimitMessage({
        allowed: false,
        reason: "global_daily",
        userDailyLimit: 5,
      }),
    ).toBe("오늘 준비된 AI 동선 초안을 모두 사용했어요. 내일 다시 시도해 주세요.");
    expect(
      getAiItineraryUsageLimitMessage({
        allowed: false,
        reason: "global_monthly",
        userDailyLimit: 5,
      }),
    ).toBe("이번 달 AI 동선 초안 한도에 도달했어요. 다음 달에 다시 시도해 주세요.");
  });
});
