"use client";

import type { Trip } from "@/entities/trip/model/trip";
import { getTripMemberLabels } from "@/entities/trip/lib/get-trip-member-labels";
import { createMockAiItineraryPlan } from "@/features/ai-itinerary/api/mock-itinerary-plan";
import type { AiItineraryPlan, AiItineraryPlanResult } from "@/features/ai-itinerary/model/ai-itinerary-plan";
import {
  applyAiItineraryPlanToDayNotes,
  type AiItineraryPlanImportFeedback,
} from "@/features/ai-itinerary/model/apply-ai-itinerary-plan";
import { AiItineraryPlannerDialog } from "@/features/ai-itinerary/ui/ai-itinerary-planner-dialog";
import type { TripWorkspaceNavigation } from "@/features/collaboration/model/trip-workspace-navigation";
import { useTripWorkspaceNavigation } from "@/features/collaboration/model/use-trip-workspace-navigation";
import { TripWorkspaceTabs } from "@/features/collaboration/ui/trip-workspace-tabs";
import { demoPlaceSearchAdapter } from "@/features/demo/api/demo-place-search-adapter";
import {
  demoDefaultWorkspaceView,
  demoWorkspaceViews,
  isDemoWorkspaceView,
} from "@/features/demo/model/demo-navigation";
import { demoCollaborator } from "@/features/demo/model/demo-collaborator-script";
import { demoCurrentUserId, demoMembers } from "@/features/demo/model/demo-trip";
import { DemoBanner } from "@/features/demo/ui/demo-banner";
import { useDemoWorkspaceContext } from "@/features/demo/ui/demo-workspace-provider";
import { useItineraryEditorController } from "@/features/itinerary-editor/model/use-itinerary-editor";
import {
  ItineraryEditorWorkspaceView,
  type ItinerarySelectionCollaborator,
} from "@/features/itinerary-editor/ui/itinerary-editor-workspace";
import { mockDirectionsAdapter } from "@/features/map-sync/api/mock-directions-adapter";
import { mockPlaceDetailsAdapter } from "@/features/place-search/api/mock-place-details-adapter";
import {
  PlaceProviderAdaptersProvider,
  type PlaceProviderAdapters,
} from "@/features/place-search/model/place-provider-adapters";
import { TripPreparationChecklistController } from "@/features/preparation-checklist/ui/trip-preparation-checklist";
import { TripBriefingDialog } from "@/features/trip-briefing/ui/trip-briefing-dialog";
import { TripExpenseWorkspaceController } from "@/features/trip-expenses/ui/trip-expense-workspace";
import { createTripOverview } from "@/features/trip-overview/model/trip-overview";
import { TripOverviewWorkspaceView } from "@/features/trip-overview/ui/trip-overview-workspace";

// Module-level so the context value is referentially stable and place hooks do not re-run.
const demoPlaceProviderAdapters: PlaceProviderAdapters = {
  details: mockPlaceDetailsAdapter,
  search: demoPlaceSearchAdapter,
};

async function requestDemoAiItineraryPlan(trip: Trip): Promise<AiItineraryPlanResult> {
  return { plan: createMockAiItineraryPlan(trip), source: "mock" };
}

const demoMemberIds = demoMembers.map((member) => member.userId);

type DemoTripWorkspaceProps = {
  initialNavigation: TripWorkspaceNavigation;
};

/**
 * The collaborative trip workspace backed by local state and deterministic providers. It reuses
 * the production views and domain mutations; only storage and provider adapters differ.
 */
export function DemoTripWorkspace({ initialNavigation }: DemoTripWorkspaceProps) {
  const { collaborator, workspace } = useDemoWorkspaceContext();
  const { checklist, expenses, settlement, tripItinerary } = workspace.document;
  const { trip } = tripItinerary;
  const workspaceNavigation = useTripWorkspaceNavigation({
    dayIds: tripItinerary.itinerary.dayOrder,
    defaultView: demoDefaultWorkspaceView,
    initialNavigation,
    pathname: "/demo",
  });
  const activeView = isDemoWorkspaceView(workspaceNavigation.navigation.view)
    ? workspaceNavigation.navigation.view
    : demoDefaultWorkspaceView;
  const editor = useItineraryEditorController({
    canEditItinerary: true,
    commitMutation: workspace.commitItineraryMutation,
    currentUserId: demoCurrentUserId,
    initialStatusMessage: "샘플 일정을 불러왔어요. 카드를 끌어 순서를 바꿔 보세요.",
    onSelectedDayChange: workspaceNavigation.selectDay,
    selectedDayId: workspaceNavigation.navigation.selectedDayId,
    tripItinerary,
  });
  const expenseItems = Object.values(expenses.items);
  const preparationItems = Object.values(checklist.items);
  const overview = createTripOverview({
    expenses: expenseItems,
    itinerary: tripItinerary.itinerary,
    memberIds: demoMemberIds,
    preparationItems,
    settlementState: settlement,
  });
  const memberLabels = getTripMemberLabels(demoMembers, demoCurrentUserId);
  // Shown on the card only. A collaborator's selection never moves the visitor's own view.
  const selectedItemCollaborators: ItinerarySelectionCollaborator[] =
    collaborator.presence.online && collaborator.presence.selectedItemId
      ? [
          {
            color: demoCollaborator.color,
            connectionId: demoCollaborator.connectionId,
            name: demoCollaborator.name,
            selectedItemId: collaborator.presence.selectedItemId,
          },
        ]
      : [];

  function handleReset() {
    workspace.reset();
    collaborator.restart();
  }

  function applyAiItineraryPlan(plan: AiItineraryPlan): AiItineraryPlanImportFeedback {
    // Apply against the latest committed document, as the Liveblocks mutation does.
    const mutationState: { result: ReturnType<typeof applyAiItineraryPlanToDayNotes> | null } = {
      result: null,
    };
    const commitResult = workspace.commitItineraryMutation((current) => {
      mutationState.result = applyAiItineraryPlanToDayNotes(current, plan);
      return mutationState.result;
    });
    const result = mutationState.result;

    if (!commitResult.success || !result?.success) {
      return {
        message: commitResult.success
          ? "AI 동선 초안을 일정에 반영하지 못했습니다. 다시 시도해 주세요."
          : commitResult.message,
        success: false,
      };
    }

    return {
      importedDayCount: result.importedDayCount,
      preservedDayCount: result.preservedDayCount,
      success: true,
      unmatchedDayCount: result.unmatchedDayCount,
    };
  }

  return (
    <PlaceProviderAdaptersProvider adapters={demoPlaceProviderAdapters}>
      <DemoBanner
        collaboratorActivity={collaborator.presence.lastActivity}
        collaboratorName={demoCollaborator.name}
        history={{
          canRedo: workspace.canRedo,
          canUndo: workspace.canUndo,
          redo: workspace.redo,
          undo: workspace.undo,
        }}
        isCollaboratorPaused={collaborator.isPaused}
        isCollaboratorFinished={collaborator.isFinished}
        onReset={handleReset}
        onToggleCollaboratorPaused={collaborator.togglePaused}
      />
      <TripWorkspaceTabs
        activeView={activeView}
        onChange={workspaceNavigation.selectView}
        views={demoWorkspaceViews}
      />
      {activeView === "overview" ? (
        <TripOverviewWorkspaceView
          headerActions={
            <>
              <AiItineraryPlannerDialog
                onApplyPlan={applyAiItineraryPlan}
                requestPlan={requestDemoAiItineraryPlan}
                trip={trip}
              />
              <TripBriefingDialog
                currentUserId={demoCurrentUserId}
                expenses={expenseItems}
                itinerary={tripItinerary.itinerary}
                members={demoMembers}
                preparationItems={preparationItems}
                settlementState={settlement}
                trip={trip}
              />
            </>
          }
          onNavigate={workspaceNavigation.selectView}
          overview={overview}
          trip={trip}
        />
      ) : null}
      {activeView === "itinerary" ? (
        <ItineraryEditorWorkspaceView
          canEditItinerary
          directionsAdapter={mockDirectionsAdapter}
          editor={editor}
          memberLabels={memberLabels}
          selectedItemCollaborators={selectedItemCollaborators}
        />
      ) : null}
      {activeView === "preparation" ? (
        <TripPreparationChecklistController
          canEditChecklist
          checklist={checklist}
          commitMutation={workspace.commitChecklistMutation}
          currentUserId={demoCurrentUserId}
          initialStatusMessage="샘플 준비 목록을 불러왔어요."
          members={demoMembers}
        />
      ) : null}
      {activeView === "expenses" ? (
        <TripExpenseWorkspaceController
          canEditExpenses
          commitMutation={workspace.commitExpenseMutation}
          currentUserId={demoCurrentUserId}
          expenses={expenses}
          initialStatusMessage="샘플 경비를 불러왔어요."
          members={demoMembers}
          settlementState={settlement}
          toggleTransferCompletion={workspace.toggleTransferCompletion}
        />
      ) : null}
    </PlaceProviderAdaptersProvider>
  );
}
