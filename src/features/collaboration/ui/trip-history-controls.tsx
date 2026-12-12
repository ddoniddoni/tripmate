"use client";

import {
  useCanRedo,
  useCanUndo,
  useRedo,
  useUndo,
} from "@liveblocks/react";
import { useCallback, useEffect, useEffectEvent, useState } from "react";

import { HeaderActionIcon } from "@/shared/ui/header-action-icon";

type TripHistoryControlsProps = {
  canEditItinerary: boolean;
};

/** A history backend. Liveblocks supplies the shared one; the public demo supplies a local stack. */
export type HistorySource = {
  canRedo: boolean;
  canUndo: boolean;
  redo: () => void;
  undo: () => void;
};

type HistoryControlsProps = TripHistoryControlsProps & {
  history: HistorySource;
};

function isTextEditingElement(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.isContentEditable ||
    target.matches("input, textarea, select, [contenteditable='true']")
  );
}

function useLiveblocksHistory(): HistorySource {
  return {
    canRedo: useCanRedo(),
    canUndo: useCanUndo(),
    redo: useRedo(),
    undo: useUndo(),
  };
}

function useHistoryActions({ canEditItinerary, history }: HistoryControlsProps) {
  const { canRedo, canUndo, redo, undo } = history;
  const [historyMessage, setHistoryMessage] = useState("");
  const undoDisabled = !canEditItinerary || !canUndo;
  const redoDisabled = !canEditItinerary || !canRedo;
  const undoTitle = !canEditItinerary
    ? "보기 전용 권한에서는 되돌릴 수 없어요."
    : canUndo
      ? "마지막 변경 실행 취소 (⌘ 또는 Ctrl+Z)"
      : "되돌릴 변경이 없어요.";
  const redoTitle = !canEditItinerary
    ? "보기 전용 권한에서는 다시 실행할 수 없어요."
    : canRedo
      ? "실행 취소한 변경 다시 적용 (⌘ 또는 Ctrl+Shift+Z)"
      : "다시 실행할 변경이 없어요.";

  const handleUndo = useCallback(() => {
    if (undoDisabled) {
      return;
    }

    undo();
    setHistoryMessage("마지막 변경을 실행 취소했습니다.");
  }, [undo, undoDisabled]);

  const handleRedo = useCallback(() => {
    if (redoDisabled) {
      return;
    }

    redo();
    setHistoryMessage("실행 취소한 변경을 다시 적용했습니다.");
  }, [redo, redoDisabled]);

  const handleHistoryShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (
      !(event.metaKey || event.ctrlKey) ||
      event.key.toLowerCase() !== "z" ||
      isTextEditingElement(event.target)
    ) {
      return;
    }

    if (event.shiftKey) {
      if (!redoDisabled) {
        event.preventDefault();
        handleRedo();
      }
      return;
    }

    if (!undoDisabled) {
      event.preventDefault();
      handleUndo();
    }
  });

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      handleHistoryShortcut(event);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return {
    handleRedo,
    handleUndo,
    historyMessage,
    redoDisabled,
    redoTitle,
    undoDisabled,
    undoTitle,
  };
}

export function TripHistoryShortcuts({ canEditItinerary }: TripHistoryControlsProps) {
  const history = useLiveblocksHistory();

  return <HistoryShortcuts canEditItinerary={canEditItinerary} history={history} />;
}

export function TripHistoryControls({ canEditItinerary }: TripHistoryControlsProps) {
  const history = useLiveblocksHistory();

  return <HistoryControls canEditItinerary={canEditItinerary} history={history} />;
}

/** Keyboard-only history. Render either this or `HistoryControls`, never both, to avoid double undo. */
export function HistoryShortcuts({ canEditItinerary, history }: HistoryControlsProps) {
  const { historyMessage } = useHistoryActions({ canEditItinerary, history });

  return (
    <span className="sr-only" role="status" aria-live="polite">
      {historyMessage}
    </span>
  );
}

export function HistoryControls({ canEditItinerary, history }: HistoryControlsProps) {
  const {
    handleRedo,
    handleUndo,
    historyMessage,
    redoDisabled,
    redoTitle,
    undoDisabled,
    undoTitle,
  } = useHistoryActions({ canEditItinerary, history });

  return (
    <div className="history-controls" role="group" aria-label="일정 변경 이력">
      <button
        type="button"
        aria-label="마지막 변경 실행 취소"
        aria-keyshortcuts="Meta+Z Control+Z"
        disabled={undoDisabled}
        onClick={handleUndo}
        title={undoTitle}
      >
        <HeaderActionIcon name="undo" />
        <span className="history-control-label">되돌리기</span>
        <span className="history-control-shortcut" aria-hidden="true">
          ⌘Z
        </span>
      </button>
      <button
        type="button"
        aria-label="실행 취소한 변경 다시 적용"
        aria-keyshortcuts="Meta+Shift+Z Control+Shift+Z"
        disabled={redoDisabled}
        onClick={handleRedo}
        title={redoTitle}
      >
        <HeaderActionIcon name="redo" />
        <span className="history-control-label">다시 실행</span>
        <span className="history-control-shortcut" aria-hidden="true">
          ⇧⌘Z
        </span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {historyMessage}
      </span>
    </div>
  );
}
