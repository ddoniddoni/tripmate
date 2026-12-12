import { afterEach, describe, expect, it, vi } from "vitest";

import { getAiItineraryLimits } from "@/features/ai-itinerary/api/ai-itinerary-limits";

describe("getAiItineraryLimits", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses conservative defaults when no limits are configured", () => {
    vi.stubEnv("AI_ITINERARY_DAILY_LIMIT", undefined);
    vi.stubEnv("AI_ITINERARY_MONTHLY_LIMIT", undefined);
    vi.stubEnv("AI_ITINERARY_USER_DAILY_LIMIT", undefined);

    expect(getAiItineraryLimits()).toEqual({ daily: 50, monthly: 500, userDaily: 5 });
  });

  it("reads configured limits", () => {
    vi.stubEnv("AI_ITINERARY_DAILY_LIMIT", "20");
    vi.stubEnv("AI_ITINERARY_MONTHLY_LIMIT", "200");
    vi.stubEnv("AI_ITINERARY_USER_DAILY_LIMIT", "2");

    expect(getAiItineraryLimits()).toEqual({ daily: 20, monthly: 200, userDaily: 2 });
  });

  it.each(["0", "-1", "1.5", "many"])("rejects an invalid limit of %s", (value) => {
    vi.stubEnv("AI_ITINERARY_USER_DAILY_LIMIT", value);

    expect(() => getAiItineraryLimits()).toThrow(
      "AI 동선 추천 사용 한도 설정이 올바르지 않습니다.",
    );
  });
});
