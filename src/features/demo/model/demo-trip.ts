import { createEmptyTripExpenseSettlementState } from "@/entities/expense/model/trip-expense-settlement-state";
import { tripExpenseDocumentSchema } from "@/entities/expense/model/trip-expense";
import { parseTripItinerary } from "@/entities/itinerary/model/trip-itinerary";
import type { PlaceSnapshot } from "@/entities/place/model/place-snapshot";
import { preparationChecklistDocumentSchema } from "@/entities/preparation-checklist/model/preparation-checklist";
import type { TripMember } from "@/entities/trip/model/trip-membership";
import type { DemoWorkspaceDocument } from "@/features/demo/model/demo-workspace-history";
import { demoPlaces } from "@/features/demo/model/demo-places";

export const demoTripId = "demo-jeju-trip";

const demoUserIds = {
  junho: "00000000-0000-4000-8000-0000000000a3",
  me: "00000000-0000-4000-8000-0000000000a1",
  minji: "00000000-0000-4000-8000-0000000000a2",
} as const;

export const demoCurrentUserId = demoUserIds.me;

/** Synthetic companions. The visitor always plays the trip owner, "지우". */
export const demoMembers: readonly TripMember[] = [
  { displayName: "지우", role: "owner", userId: demoUserIds.me },
  { displayName: "민지", role: "editor", userId: demoUserIds.minji },
  { displayName: "준호", role: "editor", userId: demoUserIds.junho },
];

/** Days between today and the sample trip, so the demo always shows an upcoming trip. */
export const demoTripLeadDays = 21;
const demoTripLengthDays = 4;

export function addCalendarDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

/** Today's calendar date in the trip's time zone, independent of the server's locale. */
export function getCalendarDateInTimeZone(now: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone,
    year: "numeric",
  }).format(now);
}

type DemoItemSeed = {
  durationMinutes: number;
  id: string;
  note?: string;
  place: PlaceSnapshot;
  startTime: string;
};

type DemoDaySeed = {
  items: readonly DemoItemSeed[];
  note?: string;
};

const demoDaySeeds: readonly DemoDaySeed[] = [
  {
    items: [
      { durationMinutes: 30, id: "demo-arrival", note: "렌터카 픽업 · 민지 운전", place: demoPlaces.airport, startTime: "10:00" },
      { durationMinutes: 60, id: "demo-breakfast", note: "웨이팅 있으면 근처 김밥집으로", place: demoPlaces.woojin, startTime: "11:00" },
      { durationMinutes: 120, id: "demo-hamdeok", note: "산책하고 바다 보며 커피", place: demoPlaces.hamdeok, startTime: "13:00" },
      { durationMinutes: 90, id: "demo-bijarim", note: "편한 신발 챙기기", place: demoPlaces.bijarim, startTime: "15:40" },
    ],
    note: "도착하자마자 동쪽으로! 숙소 체크인은 18시 이후.",
  },
  {
    items: [
      { durationMinutes: 90, id: "demo-seongsan", note: "일출 보려면 06시 전에 출발", place: demoPlaces.seongsan, startTime: "06:30" },
      { durationMinutes: 60, id: "demo-seopjikoji", place: demoPlaces.seopjikoji, startTime: "08:30" },
      { durationMinutes: 180, id: "demo-udo", note: "배편 시간 확인 필수 · 전기자전거 대여", place: demoPlaces.udoFerry, startTime: "10:00" },
    ],
  },
  {
    items: [
      { durationMinutes: 90, id: "demo-osulloc", place: demoPlaces.osulloc, startTime: "10:00" },
      { durationMinutes: 120, id: "demo-hyeopjae", note: "노을 전에 사진 찍기", place: demoPlaces.hyeopjae, startTime: "11:50" },
      { durationMinutes: 90, id: "demo-aewol", place: demoPlaces.aewolCafe, startTime: "15:00" },
      { durationMinutes: 90, id: "demo-dinner", note: "예약 18:50 · 4인", place: demoPlaces.blackPork, startTime: "19:00" },
    ],
    note: "서쪽 해안 드라이브 데이",
  },
  {
    items: [
      { durationMinutes: 60, id: "demo-market", note: "귤·오메기떡 기념품", place: demoPlaces.dongmunMarket, startTime: "10:00" },
      { durationMinutes: 30, id: "demo-departure", note: "렌터카 반납 후 셔틀", place: demoPlaces.airport, startTime: "12:30" },
    ],
  },
];

function getDemoDayId(dayIndex: number) {
  return `demo-day-${dayIndex + 1}`;
}

export type CreateDemoWorkspaceDocumentOptions = {
  now: Date;
  startDate: string;
};

/**
 * Builds the sample trip shown on the public demo. Every document goes through the same domain
 * schemas as collaborative data, so the demo can never render an invariant-breaking itinerary.
 */
export function createDemoWorkspaceDocument({
  now,
  startDate,
}: CreateDemoWorkspaceDocumentOptions): DemoWorkspaceDocument {
  const timestamp = now.toISOString();
  const dayOrder = demoDaySeeds.map((_, dayIndex) => getDemoDayId(dayIndex));
  const days = Object.fromEntries(
    demoDaySeeds.map((daySeed, dayIndex) => {
      const dayId = getDemoDayId(dayIndex);

      return [
        dayId,
        {
          date: addCalendarDays(startDate, dayIndex),
          id: dayId,
          itemIds: daySeed.items.map((item) => item.id),
          note: daySeed.note,
          tripId: demoTripId,
        },
      ];
    }),
  );
  const items = Object.fromEntries(
    demoDaySeeds.flatMap((daySeed, dayIndex) =>
      daySeed.items.map((item) => [
        item.id,
        {
          ...item,
          createdBy: dayIndex % 2 === 0 ? demoUserIds.me : demoUserIds.minji,
          dayId: getDemoDayId(dayIndex),
          updatedAt: timestamp,
        },
      ]),
    ),
  );

  const tripItinerary = parseTripItinerary({
    itinerary: {
      dayOrder,
      days,
      items,
      placeSuggestions: {
        "demo-suggestion-camellia": {
          comments: {
            "demo-comment-1": {
              body: "동백은 지났을 수도 있는데 산책하기 좋대!",
              createdAt: timestamp,
              createdBy: demoUserIds.junho,
              id: "demo-comment-1",
            },
          },
          createdAt: timestamp,
          createdBy: demoUserIds.minji,
          dayId: getDemoDayId(2),
          id: "demo-suggestion-camellia",
          note: "오설록 근처라 동선이 괜찮아요",
          place: demoPlaces.camelliaHill,
          votes: { [demoUserIds.junho]: timestamp, [demoUserIds.minji]: timestamp },
        },
      },
    },
    trip: {
      destination: "대한민국 · 제주도",
      endDate: addCalendarDays(startDate, demoTripLengthDays - 1),
      id: demoTripId,
      startDate,
      timeZone: "Asia/Seoul",
      title: "셋이서 떠나는 봄 제주",
    },
  });

  const checklist = preparationChecklistDocumentSchema.parse({
    items: {
      "demo-prep-car": {
        assigneeId: demoUserIds.minji,
        category: "booking",
        completedAt: timestamp,
        createdAt: timestamp,
        createdBy: demoUserIds.minji,
        dueDate: addCalendarDays(startDate, -14),
        id: "demo-prep-car",
        isPriority: false,
        title: "렌터카 예약 (완전자차)",
      },
      "demo-prep-ferry": {
        assigneeId: demoUserIds.junho,
        category: "transport",
        completedAt: null,
        createdAt: timestamp,
        createdBy: demoUserIds.junho,
        dueDate: addCalendarDays(startDate, -1),
        id: "demo-prep-ferry",
        isPriority: true,
        title: "우도 배편 시간 확인",
      },
      "demo-prep-packing": {
        assigneeId: null,
        category: "packing",
        completedAt: null,
        createdAt: timestamp,
        createdBy: demoUserIds.me,
        dueDate: null,
        id: "demo-prep-packing",
        isPriority: false,
        title: "선크림 · 우산 · 보조배터리",
      },
      "demo-prep-stay": {
        assigneeId: demoUserIds.me,
        category: "booking",
        completedAt: null,
        createdAt: timestamp,
        createdBy: demoUserIds.me,
        dueDate: addCalendarDays(startDate, -7),
        id: "demo-prep-stay",
        isPriority: true,
        title: "숙소 체크인 시간 문의",
      },
    },
  });

  const allMemberIds = demoMembers.map((member) => member.userId);
  const expenses = tripExpenseDocumentSchema.parse({
    items: {
      "demo-expense-car": {
        amount: 150_000,
        category: "transport",
        createdAt: timestamp,
        createdBy: demoUserIds.minji,
        id: "demo-expense-car",
        paidBy: demoUserIds.minji,
        participantIds: allMemberIds,
        title: "렌터카 3일",
      },
      "demo-expense-dinner": {
        amount: 96_000,
        category: "food",
        createdAt: timestamp,
        createdBy: demoUserIds.junho,
        id: "demo-expense-dinner",
        paidBy: demoUserIds.junho,
        participantIds: allMemberIds,
        title: "흑돼지 저녁",
      },
      "demo-expense-stay": {
        amount: 360_000,
        category: "stay",
        createdAt: timestamp,
        createdBy: demoUserIds.me,
        id: "demo-expense-stay",
        paidBy: demoUserIds.me,
        participantIds: allMemberIds,
        title: "숙소 3박",
      },
    },
  });

  return {
    checklist,
    expenses,
    settlement: createEmptyTripExpenseSettlementState(),
    tripItinerary,
  };
}
