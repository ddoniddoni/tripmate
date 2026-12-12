import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/features/auth/model/get-authenticated-user";
import { LandingPage } from "@/features/landing/ui/landing-page";

const description =
  "가고 싶은 곳을 모으고, 하루 동선을 짜고, 친구와 같이 고치는 여행 일정판. 로그인 없이 샘플 제주 여행으로 바로 체험해 보세요.";

export const metadata: Metadata = {
  description,
  openGraph: {
    description,
    locale: "ko_KR",
    siteName: "TripMate",
    title: "TripMate · 함께 만드는 여행 일정",
    type: "website",
    url: "/",
  },
  title: { absolute: "TripMate · 함께 만드는 여행 일정" },
  twitter: {
    card: "summary_large_image",
    description,
    title: "TripMate · 함께 만드는 여행 일정",
  },
};

export default async function HomePage() {
  // Signed-in travelers come here for their trips, not the introduction.
  if (await getAuthenticatedUser()) {
    redirect("/trips");
  }

  return <LandingPage />;
}
