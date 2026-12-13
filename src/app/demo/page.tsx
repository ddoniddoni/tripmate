import type { Metadata } from "next";

import { getDemoWorkspaceNavigation } from "@/features/demo/model/demo-navigation";
import {
  addCalendarDays,
  createDemoWorkspaceDocument,
  demoTripLeadDays,
  getCalendarDateInTimeZone,
} from "@/features/demo/model/demo-trip";
import { DemoCollaborationStatus } from "@/features/demo/ui/demo-collaboration-status";
import { DemoTripWorkspace } from "@/features/demo/ui/demo-trip-workspace";
import { DemoWorkspaceProvider } from "@/features/demo/ui/demo-workspace-provider";
import { ItineraryEditorShell } from "@/features/itinerary-editor/ui/itinerary-editor-shell";

export const metadata: Metadata = {
  description: "로그인 없이 샘플 제주 여행판에서 TripMate의 일정·지도·준비물·경비 기능을 체험해 보세요.",
  title: "체험하기",
};

type DemoPageProps = {
  searchParams: Promise<{ day?: string; view?: string }>;
};

// Public, unauthenticated route. It renders synthetic data and a scripted collaborator only and
// never touches Supabase, Liveblocks, or paid provider APIs; the only external load is the
// metered Google map.
export default async function DemoPage({ searchParams }: DemoPageProps) {
  const params = await searchParams;
  const now = new Date();
  const startDate = addCalendarDays(getCalendarDateInTimeZone(now, "Asia/Seoul"), demoTripLeadDays);
  const initialDocument = createDemoWorkspaceDocument({ now, startDate });
  const initialNavigation = getDemoWorkspaceNavigation(
    params,
    initialDocument.tripItinerary.itinerary.dayOrder,
  );

  return (
    <DemoWorkspaceProvider initialDocument={initialDocument}>
      <ItineraryEditorShell
        collaborationControl={<DemoCollaborationStatus />}
        homeHref="/"
        homeLabel="TripMate 처음 화면으로 이동"
        itineraryEditor={<DemoTripWorkspace initialNavigation={initialNavigation} />}
        tripItinerary={initialDocument.tripItinerary}
      />
    </DemoWorkspaceProvider>
  );
}
