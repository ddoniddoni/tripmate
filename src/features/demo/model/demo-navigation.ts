import {
  getTripWorkspaceNavigation,
  type TripWorkspaceNavigation,
  type TripWorkspaceView,
} from "@/features/collaboration/model/trip-workspace-navigation";

/** Settings are omitted: cover upload, membership, and deletion need a real, owned trip. */
export const demoWorkspaceViews = [
  "overview",
  "itinerary",
  "preparation",
  "expenses",
] as const satisfies readonly TripWorkspaceView[];

export type DemoWorkspaceView = (typeof demoWorkspaceViews)[number];

export function isDemoWorkspaceView(view: TripWorkspaceView): view is DemoWorkspaceView {
  return (demoWorkspaceViews as readonly TripWorkspaceView[]).includes(view);
}

type DemoWorkspaceSearchParams = {
  day?: string | string[] | undefined;
  view?: string | string[] | undefined;
};

export const demoDefaultWorkspaceView: DemoWorkspaceView = "itinerary";

/**
 * Visitors land on the itinerary and map, the most distinctive screen, unless the URL names
 * another demo view explicitly. Views the demo does not offer fall back to the itinerary.
 */
export function getDemoWorkspaceNavigation(
  searchParams: DemoWorkspaceSearchParams,
  dayIds: readonly string[],
): TripWorkspaceNavigation {
  const navigation = getTripWorkspaceNavigation(searchParams, dayIds, demoDefaultWorkspaceView);

  return isDemoWorkspaceView(navigation.view)
    ? navigation
    : { ...navigation, view: demoDefaultWorkspaceView };
}
