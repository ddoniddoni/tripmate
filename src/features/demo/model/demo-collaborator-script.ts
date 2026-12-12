import {
  addPlaceSuggestionComment,
  updateItineraryItem,
  type ItineraryMutationResult,
} from "@/entities/itinerary/model/mutations";
import type { TripItinerary } from "@/entities/itinerary/model/trip-itinerary";
import type { TripWorkspaceView } from "@/features/collaboration/model/trip-workspace-navigation";
import { demoMembers } from "@/features/demo/model/demo-trip";
import type {
  DemoRemoteChange,
  DemoWorkspaceDocument,
} from "@/features/demo/model/demo-workspace-history";

const minji = demoMembers.find((member) => member.displayName === "민지");

if (!minji) {
  throw new Error("The demo fixture must include the simulated collaborator.");
}

export const demoCollaborator = {
  color: "#428bff",
  // A stable, non-zero id distinguishes the simulated collaborator from real connections.
  connectionId: 2,
  name: "민지",
  userId: minji.userId,
} as const;

export type DemoCollaboratorAction =
  | { type: "join"; workspace: TripWorkspaceView }
  | { type: "select-item"; itemId: string }
  | { type: "clear-selection" }
  | { type: "change-workspace"; workspace: TripWorkspaceView }
  | { type: "update-item-note"; activity: string; itemId: string; note: string }
  | { activity: string; body: string; commentId: string; suggestionId: string; type: "comment-suggestion" };

export type DemoCollaboratorStep = {
  action: DemoCollaboratorAction;
  /** Wait after the previous step (or after start) before running this one. */
  delayMs: number;
};

/** A short, one-pass scene. It ends with the collaborator still online and idle. */
export const demoCollaboratorScript: readonly DemoCollaboratorStep[] = [
  { action: { type: "join", workspace: "itinerary" }, delayMs: 2_000 },
  { action: { itemId: "demo-hamdeok", type: "select-item" }, delayMs: 3_000 },
  {
    action: {
      activity: "비자림 메모를 수정했어요",
      itemId: "demo-bijarim",
      note: "편한 신발 챙기기 · 입장 마감 17시라 15:40 출발이면 여유 있어요",
      type: "update-item-note",
    },
    delayMs: 5_000,
  },
  { action: { itemId: "demo-bijarim", type: "select-item" }, delayMs: 1_500 },
  {
    action: {
      activity: "카멜리아힐 후보에 의견을 남겼어요",
      body: "나도 찬성! 오설록이랑 묶으면 이동 20분이면 돼요",
      commentId: "demo-comment-minji",
      suggestionId: "demo-suggestion-camellia",
      type: "comment-suggestion",
    },
    delayMs: 5_000,
  },
  { action: { type: "clear-selection" }, delayMs: 3_000 },
  { action: { type: "change-workspace", workspace: "preparation" }, delayMs: 3_000 },
];

export type DemoCollaboratorPresence = {
  activeWorkspace: TripWorkspaceView | null;
  lastActivity: string | null;
  online: boolean;
  selectedItemId: string | null;
};

export const initialDemoCollaboratorPresence: DemoCollaboratorPresence = {
  activeWorkspace: null,
  lastActivity: null,
  online: false,
  selectedItemId: null,
};

/** Presence after an action. Document edits only update the activity line when they applied. */
export function applyDemoCollaboratorAction(
  presence: DemoCollaboratorPresence,
  action: DemoCollaboratorAction,
  { documentChangeApplied }: { documentChangeApplied: boolean },
): DemoCollaboratorPresence {
  switch (action.type) {
    case "join":
      return { ...presence, activeWorkspace: action.workspace, online: true };
    case "select-item":
      return { ...presence, activeWorkspace: "itinerary", selectedItemId: action.itemId };
    case "clear-selection":
      return { ...presence, selectedItemId: null };
    case "change-workspace":
      return {
        ...presence,
        activeWorkspace: action.workspace,
        selectedItemId: action.workspace === "itinerary" ? presence.selectedItemId : null,
      };
    case "update-item-note":
    case "comment-suggestion":
      return documentChangeApplied ? { ...presence, lastActivity: action.activity } : presence;
  }
}

function toItineraryChange(
  mutate: (current: TripItinerary) => ItineraryMutationResult,
): DemoRemoteChange {
  return (document: DemoWorkspaceDocument) => {
    const result = mutate(document.tripItinerary);

    return result.success ? { ...document, tripItinerary: result.data } : null;
  };
}

/** The shared-document edit an action makes, built from the same domain mutations as users. */
export function getDemoCollaboratorDocumentChange(
  action: DemoCollaboratorAction,
  now: Date,
): DemoRemoteChange | null {
  const timestamp = now.toISOString();

  switch (action.type) {
    case "update-item-note":
      return toItineraryChange((current) =>
        updateItineraryItem(current, {
          changes: { note: action.note, updatedAt: timestamp },
          itemId: action.itemId,
        }),
      );
    case "comment-suggestion":
      return toItineraryChange((current) =>
        addPlaceSuggestionComment(current, {
          comment: {
            body: action.body,
            createdAt: timestamp,
            createdBy: demoCollaborator.userId,
            id: action.commentId,
          },
          suggestionId: action.suggestionId,
        }),
      );
    case "join":
    case "select-item":
    case "clear-selection":
    case "change-workspace":
      return null;
  }
}
