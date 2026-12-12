import { createSupabaseAdminClient } from "@/shared/api/supabase/admin";
import { z } from "@/shared/lib/zod";

import { getAiItineraryLimits } from "./ai-itinerary-limits";

const aiItineraryUsageLimitReasons = ["user_daily", "global_daily", "global_monthly"] as const;

export type AiItineraryUsageLimitReason = (typeof aiItineraryUsageLimitReasons)[number];

const aiItineraryUsageRowSchema = z.object({
  allowed: z.boolean(),
  daily_used: z.number().int().nonnegative(),
  limit_reason: z.enum(aiItineraryUsageLimitReasons).nullable(),
  monthly_used: z.number().int().nonnegative(),
  user_daily_used: z.number().int().nonnegative(),
});

const aiItineraryUsageResponseSchema = z.array(aiItineraryUsageRowSchema).length(1);

export type AiItineraryUsageReservation =
  | { allowed: true }
  | { allowed: false; reason: AiItineraryUsageLimitReason; userDailyLimit: number };

type AiItineraryUsageLimitErrorKind = "configuration" | "response" | "storage";

export class AiItineraryUsageLimitError extends Error {
  constructor(
    readonly kind: AiItineraryUsageLimitErrorKind,
    message: string,
  ) {
    super(message);
    this.name = "AiItineraryUsageLimitError";
  }
}

const usageUnavailableMessage =
  "AI 동선 추천 사용량을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.";

/**
 * Reserves one AI itinerary request for the user before the provider is called. Any failure
 * to read or record usage throws, so callers fail closed instead of calling the provider.
 */
export async function reserveAiItineraryUsage(
  userId: string,
): Promise<AiItineraryUsageReservation> {
  let limits: ReturnType<typeof getAiItineraryLimits>;

  try {
    limits = getAiItineraryLimits();
  } catch {
    throw new AiItineraryUsageLimitError(
      "configuration",
      "AI 동선 추천 사용 한도 설정이 올바르지 않습니다.",
    );
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.rpc("reserve_ai_itinerary_usage", {
    p_daily_limit: limits.daily,
    p_monthly_limit: limits.monthly,
    p_user_daily_limit: limits.userDaily,
    p_user_id: userId,
  });

  if (error) {
    throw new AiItineraryUsageLimitError("storage", usageUnavailableMessage);
  }

  const parsedResponse = aiItineraryUsageResponseSchema.safeParse(data);

  if (!parsedResponse.success) {
    throw new AiItineraryUsageLimitError("response", usageUnavailableMessage);
  }

  const [row] = parsedResponse.data;

  if (row.allowed) {
    return { allowed: true };
  }

  // A refusal without a reason means the database and this code disagree; do not guess.
  if (!row.limit_reason) {
    throw new AiItineraryUsageLimitError("response", usageUnavailableMessage);
  }

  return { allowed: false, reason: row.limit_reason, userDailyLimit: limits.userDaily };
}

export function getAiItineraryUsageLimitMessage(
  reservation: Extract<AiItineraryUsageReservation, { allowed: false }>,
) {
  switch (reservation.reason) {
    case "user_daily":
      return `AI 동선 초안은 하루 ${reservation.userDailyLimit}번까지 만들 수 있어요. 내일 다시 시도해 주세요.`;
    case "global_daily":
      return "오늘 준비된 AI 동선 초안을 모두 사용했어요. 내일 다시 시도해 주세요.";
    case "global_monthly":
      return "이번 달 AI 동선 초안 한도에 도달했어요. 다음 달에 다시 시도해 주세요.";
  }
}
