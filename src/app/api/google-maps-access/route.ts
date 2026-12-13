import { NextResponse } from "next/server";

import {
  GoogleMapsJavascriptUsageLimitError,
  reserveGoogleMapsJavascriptUsage,
} from "@/features/map-sync/api/supabase-google-maps-javascript-usage";

export const runtime = "nodejs";

// This route only meters map loads against the shared daily/monthly budget; it is not an
// authorization boundary. The Maps JavaScript key is browser-public and origin-restricted, so
// anonymous visitors of the public demo may reserve a load too. Every reservation still counts
// toward the same hard limit, which keeps the worst-case cost unchanged.
export async function POST() {
  if (!process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_KEY?.trim()) {
    return NextResponse.json({ message: "지도 키 설정을 확인해 주세요." }, { status: 503 });
  }

  try {
    const reservation = await reserveGoogleMapsJavascriptUsage();

    if (!reservation.allowed) {
      return NextResponse.json(
        { message: "오늘 지도 표시 한도에 도달했어요. 내일 다시 시도해 주세요." },
        { status: 429 },
      );
    }
  } catch (error) {
    if (error instanceof GoogleMapsJavascriptUsageLimitError) {
      return NextResponse.json({ message: error.message }, { status: 503 });
    }

    return NextResponse.json(
      { message: "지도 사용량을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요." },
      { status: 503 },
    );
  }

  return NextResponse.json({ allowed: true });
}
