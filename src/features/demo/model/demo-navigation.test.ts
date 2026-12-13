import { describe, expect, it } from "vitest";

import { getDemoWorkspaceNavigation } from "@/features/demo/model/demo-navigation";

const dayIds = ["demo-day-1", "demo-day-2"];

describe("demo workspace navigation", () => {
  it("opens the itinerary on the first day by default", () => {
    expect(getDemoWorkspaceNavigation({}, dayIds)).toEqual({
      selectedDayId: "demo-day-1",
      view: "itinerary",
    });
  });

  it("honors an explicit demo view and valid day from the URL", () => {
    expect(getDemoWorkspaceNavigation({ day: "demo-day-2", view: "expenses" }, dayIds)).toEqual({
      selectedDayId: "demo-day-2",
      view: "expenses",
    });
  });

  it("falls back to the itinerary for views the demo does not offer", () => {
    expect(getDemoWorkspaceNavigation({ view: "settings" }, dayIds).view).toBe("itinerary");
    expect(getDemoWorkspaceNavigation({ view: "unknown" }, dayIds).view).toBe("itinerary");
  });
});
