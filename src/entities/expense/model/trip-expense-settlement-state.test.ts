import { describe, expect, it } from "vitest";

import {
  createEmptyTripExpenseSettlementState,
  createTripExpenseSettlementTransferKey,
  getTripExpenseSettlementProgress,
  resetTripExpenseSettlementState,
  toggleTripExpenseSettlementTransferCompletion,
  tripExpenseSettlementStateSchema,
} from "@/entities/expense/model/trip-expense-settlement-state";

const transfer = {
  amount: 18_000,
  fromUserId: "user-minji",
  toUserId: "user-jiwoo",
};

describe("trip expense settlement state", () => {
  it("counts only completions from the current settlement revision", () => {
    const transferKey = createTripExpenseSettlementTransferKey(transfer);
    const state = {
      completedTransfers: {
        [transferKey]: {
          completedAt: "2026-04-18T12:00:00.000Z",
          completedBy: "user-minji",
          revision: 2,
          transferKey,
        },
      },
      revision: 2,
    };

    expect(getTripExpenseSettlementProgress([transfer], state)).toEqual({
      allTransfersCompleted: true,
      completedTransferCount: 1,
      totalTransferCount: 1,
    });
    expect(getTripExpenseSettlementProgress([transfer], createEmptyTripExpenseSettlementState())).toEqual({
      allTransfersCompleted: false,
      completedTransferCount: 0,
      totalTransferCount: 1,
    });
  });

  it("rejects a completion record that does not match its map key or revision", () => {
    expect(
      tripExpenseSettlementStateSchema.safeParse({
        completedTransfers: {
          "different-transfer": {
            completedAt: "2026-04-18T12:00:00.000Z",
            completedBy: "user-minji",
            revision: 1,
            transferKey: createTripExpenseSettlementTransferKey(transfer),
          },
        },
        revision: 2,
      }).success,
    ).toBe(false);
  });

  it("toggles a transfer completion within the current revision", () => {
    const toggleInput = {
      completedAt: "2026-04-18T12:00:00.000Z",
      completedBy: "user-minji",
      revision: 0,
      transfer,
    };
    const completed = toggleTripExpenseSettlementTransferCompletion(
      createEmptyTripExpenseSettlementState(),
      toggleInput,
    );

    expect(completed).toMatchObject({ completed: true, success: true });

    if (!completed.success) {
      throw new Error("Expected the transfer to be completed.");
    }

    expect(getTripExpenseSettlementProgress([transfer], completed.state).completedTransferCount).toBe(1);

    const reopened = toggleTripExpenseSettlementTransferCompletion(completed.state, toggleInput);

    expect(reopened).toMatchObject({ completed: false, success: true });

    if (!reopened.success) {
      throw new Error("Expected the transfer to be reopened.");
    }

    expect(reopened.state.completedTransfers).toEqual({});
  });

  it("rejects a completion requested against an outdated revision", () => {
    const state = resetTripExpenseSettlementState(createEmptyTripExpenseSettlementState());

    expect(state).toEqual({ completedTransfers: {}, revision: 1 });
    expect(
      toggleTripExpenseSettlementTransferCompletion(state, {
        completedAt: "2026-04-18T12:00:00.000Z",
        completedBy: "user-minji",
        revision: 0,
        transfer,
      }),
    ).toMatchObject({ code: "settlement-changed", success: false });
  });
});
