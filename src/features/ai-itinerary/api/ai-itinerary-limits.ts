import { z } from "@/shared/lib/zod";

const defaultAiItineraryLimits = {
  daily: 50,
  monthly: 500,
  userDaily: 5,
} as const;

const aiItineraryLimitsSchema = z.object({
  AI_ITINERARY_DAILY_LIMIT: z.coerce
    .number()
    .int()
    .min(1)
    .max(100_000)
    .default(defaultAiItineraryLimits.daily),
  AI_ITINERARY_MONTHLY_LIMIT: z.coerce
    .number()
    .int()
    .min(1)
    .max(1_000_000)
    .default(defaultAiItineraryLimits.monthly),
  AI_ITINERARY_USER_DAILY_LIMIT: z.coerce
    .number()
    .int()
    .min(1)
    .max(1_000)
    .default(defaultAiItineraryLimits.userDaily),
});

export type AiItineraryLimits = {
  daily: number;
  monthly: number;
  userDaily: number;
};

export function getAiItineraryLimits(): AiItineraryLimits {
  const parsedLimits = aiItineraryLimitsSchema.safeParse({
    AI_ITINERARY_DAILY_LIMIT: process.env.AI_ITINERARY_DAILY_LIMIT,
    AI_ITINERARY_MONTHLY_LIMIT: process.env.AI_ITINERARY_MONTHLY_LIMIT,
    AI_ITINERARY_USER_DAILY_LIMIT: process.env.AI_ITINERARY_USER_DAILY_LIMIT,
  });

  if (!parsedLimits.success) {
    throw new Error("AI 동선 추천 사용 한도 설정이 올바르지 않습니다.");
  }

  return {
    daily: parsedLimits.data.AI_ITINERARY_DAILY_LIMIT,
    monthly: parsedLimits.data.AI_ITINERARY_MONTHLY_LIMIT,
    userDaily: parsedLimits.data.AI_ITINERARY_USER_DAILY_LIMIT,
  };
}
