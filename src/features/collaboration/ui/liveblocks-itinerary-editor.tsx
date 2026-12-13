"use client";

import { shallow } from "@liveblocks/client";
import { useMutation, useOthers, useStorage } from "@liveblocks/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  applyItineraryMutationToStorage,
  getLiveblocksItinerarySnapshot,
  getLiveblocksTripDateRange,
} from "@/features/collaboration/model/liveblocks-itinerary";
import { getLiveblocksPreparationChecklistSnapshot } from "@/features/collaboration/model/liveblocks-preparation-checklist";
import {
  getLiveblocksTripExpenseSettlementState,
  getLiveblocksTripExpenseSnapshot,
} from "@/features/collaboration/model/liveblocks-trip-expenses";
import type { TripWorkspaceNavigation } from "@/features/collaboration/model/trip-workspace-navigation";
import { useTripWorkspaceNavigation } from "@/features/collaboration/model/use-trip-workspace-navigation";
import { useItinerarySelectionPresence } from "@/features/collaboration/model/use-itinerary-selection-presence";
import { useTripWorkspacePresence } from "@/features/collaboration/model/use-trip-workspace-presence";
import {
  applyAiItineraryPlanToDayNotes,
  type AiItineraryPlanImportFeedback,
} from "@/features/ai-itinerary/model/apply-ai-itinerary-plan";
import type { AiItineraryPlan } from "@/features/ai-itinerary/model/ai-itinerary-plan";
import { useItineraryEditorController } from "@/features/itinerary-editor/model/use-itinerary-editor";
import {
  ItineraryEditorWorkspaceView,
  type ItinerarySelectionCollaborator,
} from "@/features/itinerary-editor/ui/itinerary-editor-workspace";
import { TripPreparationChecklist } from "@/features/preparation-checklist/ui/trip-preparation-checklist";
import { TripHistoryShortcuts } from "@/features/collaboration/ui/trip-history-controls";
import { TripWorkspaceTabs } from "@/features/collaboration/ui/trip-workspace-tabs";
import { DeleteTripDialog } from "@/features/trip-management/ui/delete-trip-dialog";
import { EditTripDetailsDialog } from "@/features/trip-management/ui/edit-trip-details-dialog";
import { TripCoverImageForm } from "@/features/trip-management/ui/trip-cover-image-form";
import { TripSettingsWorkspace } from "@/features/trip-management/ui/trip-settings-workspace";
import { TripSharingDialog } from "@/features/trip-sharing/ui/trip-sharing-dialog";
import { AiItineraryPlannerDialog } from "@/features/ai-itinerary/ui/ai-itinerary-planner-dialog";
import { TripBriefingDialog } from "@/features/trip-briefing/ui/trip-briefing-dialog";
import { TripExpenseWorkspace } from "@/features/trip-expenses/ui/trip-expense-workspace";
import { createTripOverview } from "@/features/trip-overview/model/trip-overview";
import { TripOverviewWorkspaceView } from "@/features/trip-overview/ui/trip-overview-workspace";
import {
  createEmptyTripExpenseSettlementState,
  type TripExpenseSettlementState,
} from "@/entities/expense/model/trip-expense-settlement-state";
import { getTripMemberLabels } from "@/entities/trip/lib/get-trip-member-labels";
import type { TripInvitation } from "@/entities/trip/model/trip-invitation";
import type { TripMember, TripPermissions } from "@/entities/trip/model/trip-membership";
import type { Trip } from "@/entities/trip/model/trip";

type LiveblocksItineraryEditorProps = {
  currentUserId: string;
  initialAiPlannerOpen: boolean;
  initialWorkspaceNavigation: TripWorkspaceNavigation;
  invitations: TripInvitation[];
  members: readonly TripMember[];
  permissions: TripPermissions;
  trip: Trip;
};

type LiveblocksItineraryEditorContentProps = Omit<
  LiveblocksItineraryEditorProps,
  "initialAiPlannerOpen"
> & {
  aiPlannerOpen: boolean;
  expenses: readonly NonNullable<ReturnType<typeof getLiveblocksTripExpenseSnapshot>>["items"][string][];
  expenseSettlementState: TripExpenseSettlementState;
  onAiPlannerOpenChange: (open: boolean) => void;
  preparationItems: readonly NonNullable<
    ReturnType<typeof getLiveblocksPreparationChecklistSnapshot>
  >["items"][string][];
  tripItinerary: NonNullable<ReturnType<typeof getLiveblocksItinerarySnapshot>>;
};

function LiveblocksItineraryEditorContent({
  currentUserId,
  aiPlannerOpen,
  expenses,
  expenseSettlementState,
  initialWorkspaceNavigation,
  invitations,
  members,
  onAiPlannerOpenChange,
  permissions,
  preparationItems,
  trip,
  tripItinerary,
}: LiveblocksItineraryEditorContentProps) {
  const workspaceNavigation = useTripWorkspaceNavigation({
    dayIds: tripItinerary.itinerary.dayOrder,
    initialNavigation: initialWorkspaceNavigation,
    pathname: `/trips/${trip.id}`,
  });
  useTripWorkspacePresence(workspaceNavigation.navigation.view);
  const commitMutation = useMutation(
    ({ storage }, mutation) => applyItineraryMutationToStorage(storage, trip, mutation),
    [trip],
  );
  const applyAiItineraryPlan = useMutation(
    ({ storage }, plan: AiItineraryPlan): AiItineraryPlanImportFeedback => {
      const mutationState: {
        result: ReturnType<typeof applyAiItineraryPlanToDayNotes> | null;
      } = { result: null };
      const storageResult = applyItineraryMutationToStorage(storage, trip, (current) => {
        mutationState.result = applyAiItineraryPlanToDayNotes(current, plan);
        return mutationState.result;
      });

      if (!storageResult.success) {
        return { success: false, message: storageResult.message };
      }

      const importResult = mutationState.result;

      if (!importResult) {
        return {
          success: false,
          message: "AI 동선 초안을 일정에 반영하지 못했습니다. 다시 시도해 주세요.",
        };
      }

      if (!importResult.success) {
        return { success: false, message: importResult.message };
      }

      return {
        success: true,
        importedDayCount: importResult.importedDayCount,
        preservedDayCount: importResult.preservedDayCount,
        unmatchedDayCount: importResult.unmatchedDayCount,
      };
    },
    [trip],
  );
  const editor = useItineraryEditorController({
    canEditItinerary: permissions.canEditItinerary,
    commitMutation,
    currentUserId,
    initialStatusMessage: "공유 일정을 불러왔습니다.",
    onSelectedDayChange: workspaceNavigation.selectDay,
    selectedDayId: workspaceNavigation.navigation.selectedDayId,
    tripItinerary,
  });
  useItinerarySelectionPresence(
    workspaceNavigation.navigation.view === "itinerary" ? editor.selectedItemId : null,
  );
  const selectedItemCollaborators = useOthers(
    (others): ItinerarySelectionCollaborator[] =>
      others.flatMap((other) => {
        const selectedItemId = other.presence.selectedItineraryItemId;

        if (!selectedItemId) {
          return [];
        }

        return [
          {
            color: other.info.color,
            connectionId: other.connectionId,
            name: other.info.name,
            selectedItemId,
          },
        ];
      }),
    shallow,
  );
  const overview = createTripOverview({
    expenses,
    itinerary: tripItinerary.itinerary,
    memberIds: members.map((member) => member.userId),
    preparationItems,
    settlementState: expenseSettlementState,
  });
  const memberLabels = getTripMemberLabels(members, currentUserId);

  return (
    <>
      <TripWorkspaceTabs
        activeView={workspaceNavigation.navigation.view}
        onChange={workspaceNavigation.selectView}
      />
      {workspaceNavigation.navigation.view === "itinerary" ? (
        <TripHistoryShortcuts canEditItinerary={permissions.canEditItinerary} />
      ) : null}
      {workspaceNavigation.navigation.view === "overview" ? (
        <TripOverviewWorkspaceView
          headerActions={
            <>
              {permissions.canEditItinerary ? (
                <AiItineraryPlannerDialog
                  onApplyPlan={applyAiItineraryPlan}
                  onOpenChange={onAiPlannerOpenChange}
                  open={aiPlannerOpen}
                  trip={trip}
                />
              ) : null}
              <TripBriefingDialog
                currentUserId={currentUserId}
                expenses={expenses}
                itinerary={tripItinerary.itinerary}
                members={members}
                preparationItems={preparationItems}
                settlementState={expenseSettlementState}
                trip={trip}
              />
            </>
          }
          onNavigate={workspaceNavigation.selectView}
          overview={overview}
          trip={trip}
        />
      ) : null}
      {workspaceNavigation.navigation.view === "itinerary" ? (
        <ItineraryEditorWorkspaceView
          canEditItinerary={permissions.canEditItinerary}
          editor={editor}
          memberLabels={memberLabels}
          selectedItemCollaborators={selectedItemCollaborators}
        />
      ) : null}
      {workspaceNavigation.navigation.view === "preparation" ? (
        <TripPreparationChecklist
          canEditChecklist={permissions.canEditItinerary}
          currentUserId={currentUserId}
          members={members}
        />
      ) : null}
      {workspaceNavigation.navigation.view === "expenses" ? (
        <TripExpenseWorkspace
          canEditExpenses={permissions.canEditItinerary}
          currentUserId={currentUserId}
          members={members}
        />
      ) : null}
      {workspaceNavigation.navigation.view === "settings" ? (
        <TripSettingsWorkspace
          coverControl={
            <TripCoverImageForm
              canUpdateTrip={permissions.canUpdateTrip}
              coverImagePath={trip.coverImagePath}
              tripId={trip.id}
              tripTitle={trip.title}
            />
          }
          permissions={permissions}
          deletionControl={
            <DeleteTripDialog
              canDeleteTrip={permissions.canDeleteTrip}
              tripId={trip.id}
              tripTitle={trip.title}
            />
          }
          memberCount={members.length}
          sharingControl={
            <TripSharingDialog
              canManageMembers={permissions.canManageMembers}
              currentUserId={currentUserId}
              invitations={invitations}
              memberCount={members.length}
              members={members}
              tripId={trip.id}
              triggerLabel="멤버 관리"
            />
          }
          trip={trip}
          tripDetailsControl={
            <EditTripDetailsDialog
              canUpdateTrip={permissions.canUpdateTrip}
              destination={trip.destination}
              endDate={trip.endDate}
              startDate={trip.startDate}
              title={trip.title}
              tripId={trip.id}
            />
          }
        />
      ) : null}
    </>
  );
}

export function LiveblocksItineraryEditor({
  currentUserId,
  initialAiPlannerOpen,
  initialWorkspaceNavigation,
  invitations,
  members,
  permissions,
  trip,
}: LiveblocksItineraryEditorProps) {
  const router = useRouter();
  const [aiPlannerOpen, setAiPlannerOpen] = useState(initialAiPlannerOpen);
  const storage = useStorage((root) => root);
  const expenseSettlementCompletions = useStorage((root) => root.expenseSettlementCompletions);
  const expenseSettlementRevision = useStorage((root) => root.expenseSettlementRevision);
  const sharedDateRange = getLiveblocksTripDateRange(storage);
  const hasUpdatedTripDates =
    sharedDateRange !== null &&
    (sharedDateRange.startDate !== trip.startDate || sharedDateRange.endDate !== trip.endDate);
  const sharedTrip = sharedDateRange ? { ...trip, ...sharedDateRange } : trip;

  useEffect(() => {
    if (hasUpdatedTripDates) {
      router.refresh();
    }
  }, [hasUpdatedTripDates, router]);

  useEffect(() => {
    if (!initialAiPlannerOpen) {
      return;
    }

    const searchParams = new URLSearchParams(window.location.search);

    if (!searchParams.has("ai")) {
      return;
    }

    searchParams.delete("ai");
    const query = searchParams.toString();
    const nextPath = query ? `${window.location.pathname}?${query}` : window.location.pathname;

    window.history.replaceState(window.history.state, "", nextPath);
  }, [initialAiPlannerOpen]);

  if (!storage) {
    return (
      <section className="editor-loading-state" role="status" aria-live="polite">
        공유 일정을 불러오는 중이에요…
      </section>
    );
  }

  const tripItinerary = getLiveblocksItinerarySnapshot(sharedTrip, storage);
  const preparationChecklist = getLiveblocksPreparationChecklistSnapshot(storage);
  const expenseDocument = getLiveblocksTripExpenseSnapshot(storage);
  const expenseSettlementState =
    getLiveblocksTripExpenseSettlementState({
      expenseSettlementCompletions,
      expenseSettlementRevision,
    }) ?? createEmptyTripExpenseSettlementState();

  if (!tripItinerary) {
    return (
      <section className="editor-loading-state" role="alert">
        공유 일정을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.
      </section>
    );
  }

  return (
    <LiveblocksItineraryEditorContent
      currentUserId={currentUserId}
      aiPlannerOpen={aiPlannerOpen}
      expenses={expenseDocument ? Object.values(expenseDocument.items) : []}
      expenseSettlementState={expenseSettlementState}
      initialWorkspaceNavigation={initialWorkspaceNavigation}
      invitations={invitations}
      members={members}
      onAiPlannerOpenChange={setAiPlannerOpen}
      permissions={permissions}
      preparationItems={preparationChecklist ? Object.values(preparationChecklist.items) : []}
      trip={sharedTrip}
      tripItinerary={tripItinerary}
    />
  );
}
