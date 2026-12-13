import type { TripExpenseSettlementState } from "@/entities/expense/model/trip-expense-settlement-state";
import type { TripExpenseDocument } from "@/entities/expense/model/trip-expense";
import type { TripItinerary } from "@/entities/itinerary/model/trip-itinerary";
import type { PreparationChecklistDocument } from "@/entities/preparation-checklist/model/preparation-checklist";

/**
 * Everything a demo visitor can edit. In the collaborative editor these live in one Liveblocks
 * room; the demo keeps them in one in-memory document so a single history covers every change,
 * matching Liveblocks History semantics.
 */
export type DemoWorkspaceDocument = {
  checklist: PreparationChecklistDocument;
  expenses: TripExpenseDocument;
  settlement: TripExpenseSettlementState;
  tripItinerary: TripItinerary;
};

export type DemoWorkspaceHistory = {
  future: readonly DemoWorkspaceDocument[];
  past: readonly DemoWorkspaceDocument[];
  present: DemoWorkspaceDocument;
};

export const demoHistoryLimit = 50;

export function createDemoWorkspaceHistory(document: DemoWorkspaceDocument): DemoWorkspaceHistory {
  return { future: [], past: [], present: document };
}

/** Records a new document. A new change discards the redo stack, like any editor history. */
export function commitDemoWorkspaceDocument(
  history: DemoWorkspaceHistory,
  next: DemoWorkspaceDocument,
): DemoWorkspaceHistory {
  if (next === history.present) {
    return history;
  }

  return {
    future: [],
    past: [...history.past, history.present].slice(-demoHistoryLimit),
    present: next,
  };
}

export function undoDemoWorkspace(history: DemoWorkspaceHistory): DemoWorkspaceHistory {
  const previous = history.past.at(-1);

  if (!previous) {
    return history;
  }

  return {
    future: [history.present, ...history.future],
    past: history.past.slice(0, -1),
    present: previous,
  };
}

export function redoDemoWorkspace(history: DemoWorkspaceHistory): DemoWorkspaceHistory {
  const [next, ...remainingFuture] = history.future;

  if (!next) {
    return history;
  }

  return {
    future: remainingFuture,
    past: [...history.past, history.present].slice(-demoHistoryLimit),
    present: next,
  };
}

/** A change made by someone else. Returns null when it does not apply to the given document. */
export type DemoRemoteChange = (document: DemoWorkspaceDocument) => DemoWorkspaceDocument | null;

export type DemoRemoteChangeResult = {
  appliedToPresent: boolean;
  history: DemoWorkspaceHistory;
};

/**
 * Applies a collaborator's change the way Liveblocks History treats remote operations: it is
 * not added to the local undo stack, and undoing or redoing local work keeps it. The change is
 * therefore rebased onto every snapshot it applies to; snapshots where it does not apply (for
 * example, before the target item existed) are left as they were.
 */
export function applyRemoteDemoChange(
  history: DemoWorkspaceHistory,
  change: DemoRemoteChange,
): DemoRemoteChangeResult {
  const nextPresent = change(history.present);

  if (!nextPresent) {
    return { appliedToPresent: false, history };
  }

  const rebase = (document: DemoWorkspaceDocument) => change(document) ?? document;

  return {
    appliedToPresent: true,
    history: {
      future: history.future.map(rebase),
      past: history.past.map(rebase),
      present: nextPresent,
    },
  };
}
