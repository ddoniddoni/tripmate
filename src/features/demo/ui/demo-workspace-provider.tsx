"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { DemoWorkspaceDocument } from "@/features/demo/model/demo-workspace-history";
import { useDemoCollaborator } from "@/features/demo/model/use-demo-collaborator";
import { useDemoWorkspace } from "@/features/demo/model/use-demo-workspace";

type DemoWorkspaceContextValue = {
  collaborator: ReturnType<typeof useDemoCollaborator>;
  workspace: ReturnType<typeof useDemoWorkspace>;
};

const DemoWorkspaceContext = createContext<DemoWorkspaceContextValue | null>(null);

type DemoWorkspaceProviderProps = {
  children: ReactNode;
  initialDocument: DemoWorkspaceDocument;
};

/**
 * Owns the demo's document and simulated presence. The header (rendered by the server shell)
 * and the workspace both read it, mirroring how both read one Liveblocks room in the real editor.
 */
export function DemoWorkspaceProvider({ children, initialDocument }: DemoWorkspaceProviderProps) {
  const workspace = useDemoWorkspace(initialDocument);
  const collaborator = useDemoCollaborator({ onRemoteChange: workspace.applyRemoteChange });

  return <DemoWorkspaceContext value={{ collaborator, workspace }}>{children}</DemoWorkspaceContext>;
}

export function useDemoWorkspaceContext() {
  const context = useContext(DemoWorkspaceContext);

  if (!context) {
    throw new Error("useDemoWorkspaceContext must be used inside DemoWorkspaceProvider.");
  }

  return context;
}
