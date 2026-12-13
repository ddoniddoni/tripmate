import { describe, expect, it } from "vitest";

import {
  applyDemoCollaboratorAction,
  demoCollaborator,
  demoCollaboratorScript,
  getDemoCollaboratorDocumentChange,
  initialDemoCollaboratorPresence,
} from "@/features/demo/model/demo-collaborator-script";
import { createDemoWorkspaceDocument } from "@/features/demo/model/demo-trip";

const now = new Date("2026-12-13T03:00:00.000Z");
const document = createDemoWorkspaceDocument({ now, startDate: "2027-01-03" });

describe("demo collaborator script", () => {
  it("only targets items and suggestions that exist in the demo fixture", () => {
    for (const { action } of demoCollaboratorScript) {
      if (action.type === "select-item" || action.type === "update-item-note") {
        expect(document.tripItinerary.itinerary.items[action.itemId]).toBeDefined();
      }

      if (action.type === "comment-suggestion") {
        expect(document.tripItinerary.itinerary.placeSuggestions[action.suggestionId]).toBeDefined();
      }
    }
  });

  it("edits the shared document through domain mutations", () => {
    const noteChange = getDemoCollaboratorDocumentChange(
      { activity: "메모 수정", itemId: "demo-bijarim", note: "원격 메모", type: "update-item-note" },
      now,
    );
    const commentChange = getDemoCollaboratorDocumentChange(
      {
        activity: "의견",
        body: "좋아요",
        commentId: "remote-comment",
        suggestionId: "demo-suggestion-camellia",
        type: "comment-suggestion",
      },
      now,
    );

    const edited = noteChange?.(document);
    const commented = commentChange?.(document);

    expect(edited?.tripItinerary.itinerary.items["demo-bijarim"]?.note).toBe("원격 메모");
    expect(
      commented?.tripItinerary.itinerary.placeSuggestions["demo-suggestion-camellia"]?.comments[
        "remote-comment"
      ],
    ).toMatchObject({ body: "좋아요", createdBy: demoCollaborator.userId });
    // A repeated comment id is rejected, so rebasing never duplicates the comment.
    expect(commented && commentChange?.(commented)).toBeNull();
  });

  it("does not edit an item the visitor already removed", () => {
    const items = Object.fromEntries(
      Object.entries(document.tripItinerary.itinerary.items).filter(
        ([itemId]) => itemId !== "demo-bijarim",
      ),
    );
    const withoutItem = {
      ...document,
      tripItinerary: {
        ...document.tripItinerary,
        itinerary: { ...document.tripItinerary.itinerary, items },
      },
    };
    const change = getDemoCollaboratorDocumentChange(
      { activity: "메모 수정", itemId: "demo-bijarim", note: "원격 메모", type: "update-item-note" },
      now,
    );

    expect(change?.(withoutItem)).toBeNull();
    expect(getDemoCollaboratorDocumentChange({ itemId: "demo-bijarim", type: "select-item" }, now)).toBeNull();
  });

  it("tracks presence and reports activity only for edits that applied", () => {
    const joined = applyDemoCollaboratorAction(
      initialDemoCollaboratorPresence,
      { type: "join", workspace: "itinerary" },
      { documentChangeApplied: false },
    );
    const selected = applyDemoCollaboratorAction(
      joined,
      { itemId: "demo-hamdeok", type: "select-item" },
      { documentChangeApplied: false },
    );
    const noteAction = {
      activity: "비자림 메모를 수정했어요",
      itemId: "demo-bijarim",
      note: "원격 메모",
      type: "update-item-note",
    } as const;

    expect(selected).toMatchObject({ online: true, selectedItemId: "demo-hamdeok" });
    expect(
      applyDemoCollaboratorAction(selected, noteAction, { documentChangeApplied: false }).lastActivity,
    ).toBeNull();
    expect(
      applyDemoCollaboratorAction(selected, noteAction, { documentChangeApplied: true }).lastActivity,
    ).toBe("비자림 메모를 수정했어요");
    expect(
      applyDemoCollaboratorAction(
        selected,
        { type: "change-workspace", workspace: "preparation" },
        { documentChangeApplied: false },
      ),
    ).toMatchObject({ activeWorkspace: "preparation", selectedItemId: null });
  });
});
