"use client";

import { shallow } from "@liveblocks/client";
import { useOthers, useStatus } from "@liveblocks/react";

import { getCollaboratorActivityCopy } from "@/features/collaboration/model/collaboration-presence";
import type { TripWorkspaceView } from "@/features/collaboration/model/trip-workspace-navigation";
import {
  getCollaborationConnectionCopy,
  type CollaborationConnectionStatus,
} from "@/features/collaboration/model/trip-room";

export type CollaborationStatusCollaborator = {
  activeWorkspace?: TripWorkspaceView;
  color: string;
  connectionId: number;
  name: string;
};

type CollaborationStatusViewProps = {
  collaborators: readonly CollaborationStatusCollaborator[];
  status: CollaborationConnectionStatus;
};

export function TripCollaborationStatus() {
  const status = useStatus();
  const collaborators = useOthers(
    (others) =>
      others.map((other) => ({
        color: other.info.color,
        connectionId: other.connectionId,
        name: other.info.name,
        activeWorkspace: other.presence.activeWorkspace,
      })),
    shallow,
  );

  return <CollaborationStatusView collaborators={collaborators} status={status} />;
}

/** Presence pill shared by the Liveblocks room and the demo's simulated collaborator. */
export function CollaborationStatusView({ collaborators, status }: CollaborationStatusViewProps) {
  const connectionCopy = getCollaborationConnectionCopy(status);
  const collaboratorCount = collaborators.length;
  const activityCopy = getCollaboratorActivityCopy(collaborators);

  return (
    <div
      aria-label={`${connectionCopy}. 나 외 ${collaboratorCount}명 접속 중${activityCopy ? `. ${activityCopy}` : ""}`}
      className={`sync-pill collaboration-status collaboration-status-${status}`}
      role="status"
    >
      <i aria-hidden="true" />
      <span>{connectionCopy}</span>
      {collaboratorCount > 0 ? (
        <ol aria-hidden="true" className="collaborator-list">
          {collaborators.slice(0, 3).map((collaborator) => (
            <li
              className="collaborator-avatar"
              key={collaborator.connectionId}
              style={{ backgroundColor: collaborator.color }}
            >
              {collaborator.name.slice(0, 1)}
            </li>
          ))}
          {collaboratorCount > 3 ? (
            <li className="collaborator-avatar collaborator-avatar-overflow">
              +{collaboratorCount - 3}
            </li>
          ) : null}
        </ol>
      ) : null}
      {activityCopy ? (
        <span aria-hidden="true" className="collaboration-activity">
          {activityCopy}
        </span>
      ) : null}
    </div>
  );
}
