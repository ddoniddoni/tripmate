"use client";

import { useRef, useState } from "react";

import {
  resetTripExpenseSettlementState,
  toggleTripExpenseSettlementTransferCompletion,
  type TripExpenseSettlementTransferToggleInput,
} from "@/entities/expense/model/trip-expense-settlement-state";
import type { TripExpenseMutationResult } from "@/entities/expense/model/trip-expense";
import type { PreparationChecklistMutationResult } from "@/entities/preparation-checklist/model/preparation-checklist";
import type { PreparationChecklistMutation } from "@/features/collaboration/model/liveblocks-preparation-checklist";
import type {
  TripExpenseMutation,
  TripExpenseSettlementCompletionMutationResult,
} from "@/features/collaboration/model/liveblocks-trip-expenses";
import {
  applyRemoteDemoChange,
  commitDemoWorkspaceDocument,
  createDemoWorkspaceHistory,
  redoDemoWorkspace,
  undoDemoWorkspace,
  type DemoRemoteChange,
  type DemoWorkspaceDocument,
  type DemoWorkspaceHistory,
} from "@/features/demo/model/demo-workspace-history";
import type { CommitItineraryMutation } from "@/features/itinerary-editor/model/use-itinerary-editor";

/**
 * In-memory replacement for the Liveblocks room on the public demo. Mutations use the same pure
 * domain functions as the collaborative editor and must return their result synchronously, so
 * the latest history is mirrored in a ref that event handlers read and write.
 */
export function useDemoWorkspace(initialDocument: DemoWorkspaceDocument) {
  const [history, setHistory] = useState(() => createDemoWorkspaceHistory(initialDocument));
  const historyRef = useRef(history);

  function replaceHistory(next: DemoWorkspaceHistory) {
    historyRef.current = next;
    setHistory(next);
  }

  function commitDocument(next: DemoWorkspaceDocument) {
    replaceHistory(commitDemoWorkspaceDocument(historyRef.current, next));
  }

  const commitItineraryMutation: CommitItineraryMutation = (mutation) => {
    const current = historyRef.current.present;
    const result = mutation(current.tripItinerary);

    if (result.success) {
      commitDocument({ ...current, tripItinerary: result.data });
    }

    return result;
  };

  function commitChecklistMutation(
    mutation: PreparationChecklistMutation,
  ): PreparationChecklistMutationResult {
    const current = historyRef.current.present;
    const result = mutation(current.checklist);

    if (result.success) {
      commitDocument({ ...current, checklist: result.data });
    }

    return result;
  }

  function commitExpenseMutation(mutation: TripExpenseMutation): TripExpenseMutationResult {
    const current = historyRef.current.present;
    const result = mutation(current.expenses);

    if (result.success) {
      commitDocument({
        ...current,
        expenses: result.data,
        settlement: resetTripExpenseSettlementState(current.settlement),
      });
    }

    return result;
  }

  function toggleTransferCompletion(
    input: TripExpenseSettlementTransferToggleInput,
  ): TripExpenseSettlementCompletionMutationResult {
    const current = historyRef.current.present;
    const result = toggleTripExpenseSettlementTransferCompletion(current.settlement, input);

    if (!result.success) {
      return result;
    }

    commitDocument({ ...current, settlement: result.state });
    return { completed: result.completed, success: true };
  }

  /** Applies a simulated collaborator's edit without adding it to the local undo stack. */
  function applyRemoteChange(change: DemoRemoteChange) {
    const result = applyRemoteDemoChange(historyRef.current, change);

    if (result.appliedToPresent) {
      replaceHistory(result.history);
    }

    return result.appliedToPresent;
  }

  return {
    applyRemoteChange,
    canRedo: history.future.length > 0,
    canUndo: history.past.length > 0,
    commitChecklistMutation,
    commitExpenseMutation,
    commitItineraryMutation,
    document: history.present,
    redo: () => replaceHistory(redoDemoWorkspace(historyRef.current)),
    reset: () => replaceHistory(createDemoWorkspaceHistory(initialDocument)),
    toggleTransferCompletion,
    undo: () => replaceHistory(undoDemoWorkspace(historyRef.current)),
  };
}
