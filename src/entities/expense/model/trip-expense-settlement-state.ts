import type { ExpenseSettlementTransfer } from "@/entities/expense/model/trip-expense";
import { z } from "@/shared/lib/zod";

const stableIdSchema = z.string().trim().min(1).max(100);
const transferKeySchema = z.string().min(1).max(300);

export const tripExpenseSettlementTransferCompletionSchema = z.object({
  completedAt: z.iso.datetime({ offset: true }),
  completedBy: stableIdSchema,
  revision: z.number().int().min(0),
  transferKey: transferKeySchema,
});

export const tripExpenseSettlementStateSchema = z
  .object({
    completedTransfers: z.record(transferKeySchema, tripExpenseSettlementTransferCompletionSchema),
    revision: z.number().int().min(0),
  })
  .superRefine((state, context) => {
    Object.entries(state.completedTransfers).forEach(([transferKey, completion]) => {
      if (completion.transferKey !== transferKey) {
        context.addIssue({
          code: "custom",
          message: "송금 완료 기록 키가 일치하지 않습니다.",
          path: ["completedTransfers", transferKey, "transferKey"],
        });
      }

      if (completion.revision !== state.revision) {
        context.addIssue({
          code: "custom",
          message: "현재 정산 안내와 다른 완료 기록입니다.",
          path: ["completedTransfers", transferKey, "revision"],
        });
      }
    });
  });

export type TripExpenseSettlementTransferCompletion = z.infer<
  typeof tripExpenseSettlementTransferCompletionSchema
>;
export type TripExpenseSettlementState = z.infer<typeof tripExpenseSettlementStateSchema>;

export function createEmptyTripExpenseSettlementState(): TripExpenseSettlementState {
  return { completedTransfers: {}, revision: 0 };
}

export function createTripExpenseSettlementTransferKey(
  transfer: ExpenseSettlementTransfer,
): string {
  return JSON.stringify([transfer.fromUserId, transfer.toUserId, transfer.amount]);
}

export function getTripExpenseSettlementTransferCompletion(
  state: TripExpenseSettlementState,
  transfer: ExpenseSettlementTransfer,
): TripExpenseSettlementTransferCompletion | null {
  const completion = state.completedTransfers[createTripExpenseSettlementTransferKey(transfer)];

  return completion?.revision === state.revision ? completion : null;
}

export function getTripExpenseSettlementProgress(
  transfers: readonly ExpenseSettlementTransfer[],
  state: TripExpenseSettlementState,
) {
  const completedTransferCount = transfers.filter(
    (transfer) => getTripExpenseSettlementTransferCompletion(state, transfer) !== null,
  ).length;

  return {
    allTransfersCompleted:
      transfers.length > 0 && completedTransferCount === transfers.length,
    completedTransferCount,
    totalTransferCount: transfers.length,
  };
}

export type TripExpenseSettlementTransferToggleInput = {
  completedAt: string;
  completedBy: string;
  revision: number;
  transfer: ExpenseSettlementTransfer;
};

export type TripExpenseSettlementTransferToggleResult =
  | { completed: boolean; state: TripExpenseSettlementState; success: true }
  | {
      code: "invalid-settlement" | "settlement-changed";
      message: string;
      success: false;
    };

/**
 * Any expense change invalidates earlier transfer completions, because the suggested transfers
 * may no longer exist. Bumping the revision makes stale completion requests fail explicitly.
 */
export function resetTripExpenseSettlementState(
  state: TripExpenseSettlementState,
): TripExpenseSettlementState {
  return { completedTransfers: {}, revision: state.revision + 1 };
}

export function toggleTripExpenseSettlementTransferCompletion(
  state: TripExpenseSettlementState,
  input: TripExpenseSettlementTransferToggleInput,
): TripExpenseSettlementTransferToggleResult {
  if (state.revision !== input.revision) {
    return {
      code: "settlement-changed",
      message: "정산 안내가 바뀌어 완료 처리하지 못했습니다. 최신 안내를 확인해 주세요.",
      success: false,
    };
  }

  const transferKey = createTripExpenseSettlementTransferKey(input.transfer);

  if (state.completedTransfers[transferKey]) {
    const remainingTransfers = { ...state.completedTransfers };
    delete remainingTransfers[transferKey];

    return {
      completed: false,
      state: { ...state, completedTransfers: remainingTransfers },
      success: true,
    };
  }

  const completion = tripExpenseSettlementTransferCompletionSchema.safeParse({
    completedAt: input.completedAt,
    completedBy: input.completedBy,
    revision: input.revision,
    transferKey,
  });

  if (!completion.success) {
    return {
      code: "invalid-settlement",
      message: "정산 완료 정보를 확인해 주세요.",
      success: false,
    };
  }

  return {
    completed: true,
    state: {
      ...state,
      completedTransfers: { ...state.completedTransfers, [transferKey]: completion.data },
    },
    success: true,
  };
}
