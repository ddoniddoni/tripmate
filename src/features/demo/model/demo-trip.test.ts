import { describe, expect, it } from "vitest";

import { calculateTripExpenseSettlement } from "@/entities/expense/model/trip-expense";
import {
  addCalendarDays,
  createDemoWorkspaceDocument,
  demoCurrentUserId,
  demoMembers,
  getCalendarDateInTimeZone,
} from "@/features/demo/model/demo-trip";

const now = new Date("2026-12-13T03:00:00.000Z");

describe("demo trip fixture", () => {
  it("builds a schema-valid four-day trip that starts on the requested date", () => {
    const { tripItinerary } = createDemoWorkspaceDocument({ now, startDate: "2027-01-03" });
    const { itinerary, trip } = tripItinerary;

    expect(trip).toMatchObject({ endDate: "2027-01-06", startDate: "2027-01-03" });
    expect(itinerary.dayOrder).toHaveLength(4);
    expect(itinerary.dayOrder.map((dayId) => itinerary.days[dayId]?.date)).toEqual([
      "2027-01-03",
      "2027-01-04",
      "2027-01-05",
      "2027-01-06",
    ]);
    expect(Object.keys(itinerary.items).length).toBeGreaterThan(8);
    expect(Object.keys(itinerary.placeSuggestions)).toHaveLength(1);
  });

  it("seeds a checklist and shared expenses with a pending settlement", () => {
    const document = createDemoWorkspaceDocument({ now, startDate: "2027-01-03" });
    const settlement = calculateTripExpenseSettlement(
      Object.values(document.expenses.items),
      demoMembers.map((member) => member.userId),
    );

    expect(Object.keys(document.checklist.items)).toHaveLength(4);
    expect(settlement.transfers.length).toBeGreaterThan(0);
    expect(document.settlement).toEqual({ completedTransfers: {}, revision: 0 });
  });

  it("casts the visitor as the owner among synthetic companions", () => {
    expect(demoMembers.find((member) => member.userId === demoCurrentUserId)?.role).toBe("owner");
    expect(demoMembers).toHaveLength(3);
  });
});

describe("demo trip dates", () => {
  it("adds calendar days across month and year boundaries", () => {
    expect(addCalendarDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addCalendarDays("2027-03-01", -1)).toBe("2027-02-28");
  });

  it("reads today's date in the trip time zone", () => {
    expect(getCalendarDateInTimeZone(new Date("2026-12-13T16:00:00.000Z"), "Asia/Seoul")).toBe(
      "2026-12-14",
    );
    expect(getCalendarDateInTimeZone(new Date("2026-12-13T16:00:00.000Z"), "UTC")).toBe(
      "2026-12-13",
    );
  });
});
