import { describe, expect, it } from "vitest";

import { createDemoWorkspaceDocument } from "@/features/demo/model/demo-trip";
import {
  applyRemoteDemoChange,
  commitDemoWorkspaceDocument,
  createDemoWorkspaceHistory,
  demoHistoryLimit,
  redoDemoWorkspace,
  undoDemoWorkspace,
  type DemoWorkspaceDocument,
} from "@/features/demo/model/demo-workspace-history";

const initialDocument = createDemoWorkspaceDocument({
  now: new Date("2026-12-13T03:00:00.000Z"),
  startDate: "2027-01-03",
});

function withTitle(document: DemoWorkspaceDocument, title: string): DemoWorkspaceDocument {
  return {
    ...document,
    tripItinerary: {
      ...document.tripItinerary,
      trip: { ...document.tripItinerary.trip, title },
    },
  };
}

describe("demo workspace history", () => {
  it("undoes and redoes committed documents in order", () => {
    const first = withTitle(initialDocument, "첫 번째");
    const second = withTitle(initialDocument, "두 번째");
    const history = commitDemoWorkspaceDocument(
      commitDemoWorkspaceDocument(createDemoWorkspaceHistory(initialDocument), first),
      second,
    );

    const undoneOnce = undoDemoWorkspace(history);
    const undoneTwice = undoDemoWorkspace(undoneOnce);

    expect(undoneOnce.present).toBe(first);
    expect(undoneTwice.present).toBe(initialDocument);
    expect(undoDemoWorkspace(undoneTwice)).toBe(undoneTwice);
    expect(redoDemoWorkspace(undoneTwice).present).toBe(first);
    expect(redoDemoWorkspace(redoDemoWorkspace(undoneTwice)).present).toBe(second);
  });

  it("discards the redo stack when a new change is committed after undo", () => {
    const first = withTitle(initialDocument, "첫 번째");
    const replacement = withTitle(initialDocument, "새 변경");
    const undone = undoDemoWorkspace(
      commitDemoWorkspaceDocument(createDemoWorkspaceHistory(initialDocument), first),
    );
    const history = commitDemoWorkspaceDocument(undone, replacement);

    expect(history.present).toBe(replacement);
    expect(history.future).toEqual([]);
    expect(redoDemoWorkspace(history)).toBe(history);
  });

  it("ignores a commit that does not change the document", () => {
    const history = createDemoWorkspaceHistory(initialDocument);

    expect(commitDemoWorkspaceDocument(history, initialDocument)).toBe(history);
  });

  it("keeps a bounded number of undo steps", () => {
    let history = createDemoWorkspaceHistory(initialDocument);

    for (let index = 0; index < demoHistoryLimit + 10; index += 1) {
      history = commitDemoWorkspaceDocument(history, withTitle(initialDocument, `변경 ${index}`));
    }

    expect(history.past).toHaveLength(demoHistoryLimit);
  });

  it("keeps a remote change when local work is undone and redone", () => {
    const localEdit = withTitle(initialDocument, "내 변경");
    const history = commitDemoWorkspaceDocument(createDemoWorkspaceHistory(initialDocument), localEdit);
    const remoteNote = (document: DemoWorkspaceDocument): DemoWorkspaceDocument => ({
      ...document,
      tripItinerary: {
        ...document.tripItinerary,
        trip: { ...document.tripItinerary.trip, destination: "원격 변경" },
      },
    });

    const result = applyRemoteDemoChange(history, remoteNote);
    const undone = undoDemoWorkspace(result.history);
    const redone = redoDemoWorkspace(undone);

    expect(result.appliedToPresent).toBe(true);
    expect(result.history.past).toHaveLength(1);
    expect(undone.present.tripItinerary.trip).toMatchObject({
      destination: "원격 변경",
      title: initialDocument.tripItinerary.trip.title,
    });
    expect(redone.present.tripItinerary.trip).toMatchObject({
      destination: "원격 변경",
      title: "내 변경",
    });
  });

  it("leaves history untouched when a remote change does not apply to the present", () => {
    const history = createDemoWorkspaceHistory(initialDocument);
    const result = applyRemoteDemoChange(history, () => null);

    expect(result).toEqual({ appliedToPresent: false, history });
  });
});
