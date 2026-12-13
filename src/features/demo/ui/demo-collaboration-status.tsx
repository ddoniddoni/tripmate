"use client";

import { CollaborationStatusView } from "@/features/collaboration/ui/trip-collaboration-status";
import { demoCollaborator } from "@/features/demo/model/demo-collaborator-script";
import { useDemoWorkspaceContext } from "@/features/demo/ui/demo-workspace-provider";

export function DemoCollaborationStatus() {
  const { presence } = useDemoWorkspaceContext().collaborator;

  return (
    <>
      <span className="sync-pill demo-mode-pill">
        <i aria-hidden="true" />
        체험 모드 · 저장되지 않음
      </span>
      {presence.online ? (
        <CollaborationStatusView
          collaborators={[
            {
              activeWorkspace: presence.activeWorkspace ?? undefined,
              color: demoCollaborator.color,
              connectionId: demoCollaborator.connectionId,
              name: demoCollaborator.name,
            },
          ]}
          status="connected"
        />
      ) : null}
    </>
  );
}
