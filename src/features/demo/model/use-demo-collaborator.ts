"use client";

import { useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";

import {
  applyDemoCollaboratorAction,
  demoCollaboratorScript,
  getDemoCollaboratorDocumentChange,
  initialDemoCollaboratorPresence,
  type DemoCollaboratorStep,
} from "@/features/demo/model/demo-collaborator-script";
import type { DemoRemoteChange } from "@/features/demo/model/demo-workspace-history";

function subscribeToVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

function getIsDocumentHidden() {
  return document.visibilityState === "hidden";
}

function getIsDocumentHiddenOnServer() {
  return false;
}

type UseDemoCollaboratorOptions = {
  /** Applies a remote edit and reports whether it applied to the current document. */
  onRemoteChange: (change: DemoRemoteChange) => boolean;
  script?: readonly DemoCollaboratorStep[];
};

/**
 * Plays the simulated collaborator's scene with timers. Auto-updating content must be pausable
 * (WCAG 2.2.2), and the scene also waits while the tab is hidden so visitors do not miss it.
 * A paused step restarts its full delay on resume, which keeps the timing logic simple.
 */
export function useDemoCollaborator({
  onRemoteChange,
  script = demoCollaboratorScript,
}: UseDemoCollaboratorOptions) {
  const [presence, setPresence] = useState(initialDemoCollaboratorPresence);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPausedByUser, setIsPausedByUser] = useState(false);
  const [playbackVersion, setPlaybackVersion] = useState(0);
  const isDocumentHidden = useSyncExternalStore(
    subscribeToVisibility,
    getIsDocumentHidden,
    getIsDocumentHiddenOnServer,
  );
  const isWaiting = isPausedByUser || isDocumentHidden;
  const nextStep = script[stepIndex];

  const runStep = useEffectEvent((step: DemoCollaboratorStep) => {
    const change = getDemoCollaboratorDocumentChange(step.action, new Date());
    const documentChangeApplied = change ? onRemoteChange(change) : false;

    setPresence((current) =>
      applyDemoCollaboratorAction(current, step.action, { documentChangeApplied }),
    );
    setStepIndex((current) => current + 1);
  });

  useEffect(() => {
    if (isWaiting || !nextStep) {
      return;
    }

    const timeoutId = window.setTimeout(() => runStep(nextStep), nextStep.delayMs);

    return () => window.clearTimeout(timeoutId);
  }, [isWaiting, nextStep, playbackVersion]);

  return {
    isFinished: !nextStep,
    isPaused: isPausedByUser,
    presence,
    restart: () => {
      setPresence(initialDemoCollaboratorPresence);
      setStepIndex(0);
      setPlaybackVersion((version) => version + 1);
    },
    togglePaused: () => setIsPausedByUser((paused) => !paused),
  };
}
