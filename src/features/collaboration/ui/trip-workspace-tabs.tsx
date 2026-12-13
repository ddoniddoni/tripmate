"use client";

import {
  tripWorkspaceViews,
  type TripWorkspaceView,
} from "@/features/collaboration/model/trip-workspace-navigation";

const workspaceViewLabels: Record<TripWorkspaceView, string> = {
  expenses: "경비",
  itinerary: "일정",
  overview: "개요",
  preparation: "준비하기",
  settings: "설정",
};

function WorkspaceTabIcon({ view }: { view: TripWorkspaceView }) {
  if (view === "overview") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
      </svg>
    );
  }

  if (view === "itinerary") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M6 3v3M18 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
        <path d="m8 14 2 2 5-5" />
      </svg>
    );
  }

  if (view === "preparation") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M8 5h8M8 3h8v4H8zM6 5H5a1 1 0 0 0-1 1v14h16V6a1 1 0 0 0-1-1h-1" />
        <path d="m8 13 2 2 5-5" />
      </svg>
    );
  }

  if (view === "expenses") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <rect height="16" rx="2" width="18" x="3" y="4" />
        <path d="M3 9h18M7 15h4" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.94 1.94-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V20h-2.76v-.08A1.7 1.7 0 0 0 11.1 18.36a1.7 1.7 0 0 0-1.88.34l-.06.06-1.94-1.94.06-.06A1.7 1.7 0 0 0 7.62 14.9a1.7 1.7 0 0 0-1.56-1.03H6V11.1h.08a1.7 1.7 0 0 0 1.54-1.03 1.7 1.7 0 0 0-.34-1.88l-.06-.06 1.94-1.94.06.06a1.7 1.7 0 0 0 1.88.34 1.7 1.7 0 0 0 1.03-1.56V5h2.76v.08a1.7 1.7 0 0 0 1.03 1.54 1.7 1.7 0 0 0 1.88-.34l.06-.06 1.94 1.94-.06.06a1.7 1.7 0 0 0-.34 1.88 1.7 1.7 0 0 0 1.56 1.03H20v2.76h-.08A1.7 1.7 0 0 0 18.36 14.9c.12.38.48.72 1.04.1Z" />
    </svg>
  );
}

type TripWorkspaceTabsProps = {
  activeView: TripWorkspaceView;
  onChange: (view: TripWorkspaceView) => void;
  /** Tabs to show, in workspace order. Defaults to every workspace view. */
  views?: readonly TripWorkspaceView[];
};

export function TripWorkspaceTabs({
  activeView,
  onChange,
  views = tripWorkspaceViews,
}: TripWorkspaceTabsProps) {
  return (
    <nav aria-label="여행 작업 공간" className="trip-workspace-tabs">
      {views.map((view) => (
        <button
          aria-current={activeView === view ? "page" : undefined}
          className={activeView === view ? "trip-workspace-tab-active" : undefined}
          key={view}
          onClick={() => onChange(view)}
          type="button"
        >
          <span className="workspace-tab-icon">
            <WorkspaceTabIcon view={view} />
          </span>
          {workspaceViewLabels[view]}
        </button>
      ))}
    </nav>
  );
}
