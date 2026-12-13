"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useRef } from "react";

type ItineraryItemActionsMenuProps = {
  canMoveDown: boolean;
  canMoveUp: boolean;
  onDelete: () => void;
  onDuplicate: () => void;
  onEdit: () => void;
  onMoveDown: () => void;
  onMoveToDay: () => void;
  onMoveUp: () => void;
  placeName: string;
};

function MoreIcon() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="4" cy="9" r="1.4" />
      <circle cx="9" cy="9" r="1.4" />
      <circle cx="14" cy="9" r="1.4" />
    </svg>
  );
}

/**
 * Collects a stop's less frequent actions behind one button, so the card leads with the
 * place instead of a row of controls.
 */
export function ItineraryItemActionsMenu({
  canMoveDown,
  canMoveUp,
  onDelete,
  onDuplicate,
  onEdit,
  onMoveDown,
  onMoveToDay,
  onMoveUp,
  placeName,
}: ItineraryItemActionsMenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  // An action runs only after the menu has closed and focus is back on the trigger, so the
  // menu's own focus return never races a dialog that the action opens. Moves keep focus on
  // the trigger, which lets keyboard users move the same stop again.
  const pendingActionRef = useRef<(() => void) | null>(null);

  function queue(action: () => void) {
    pendingActionRef.current = action;
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          aria-label={`${placeName} 더 보기`}
          className="icon-button place-actions-trigger"
          ref={triggerRef}
          type="button"
        >
          <MoreIcon />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          className="place-actions-menu"
          collisionPadding={12}
          onCloseAutoFocus={(event) => {
            const action = pendingActionRef.current;

            if (!action) {
              return;
            }

            pendingActionRef.current = null;
            event.preventDefault();
            triggerRef.current?.focus();
            action();
          }}
          sideOffset={6}
        >
          <DropdownMenu.Item
            className="place-actions-menu-item"
            disabled={!canMoveUp}
            onSelect={() => queue(onMoveUp)}
          >
            위로 이동
          </DropdownMenu.Item>
          <DropdownMenu.Item
            className="place-actions-menu-item"
            disabled={!canMoveDown}
            onSelect={() => queue(onMoveDown)}
          >
            아래로 이동
          </DropdownMenu.Item>
          <DropdownMenu.Item
            className="place-actions-menu-item"
            onSelect={() => queue(onMoveToDay)}
          >
            다른 날짜로 이동
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="place-actions-menu-separator" />
          <DropdownMenu.Item className="place-actions-menu-item" onSelect={() => queue(onEdit)}>
            수정
          </DropdownMenu.Item>
          <DropdownMenu.Item
            className="place-actions-menu-item"
            onSelect={() => queue(onDuplicate)}
          >
            복제
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="place-actions-menu-separator" />
          <DropdownMenu.Item
            className="place-actions-menu-item place-actions-menu-item-danger"
            onSelect={() => queue(onDelete)}
          >
            삭제
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
