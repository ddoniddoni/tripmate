// @vitest-environment jsdom

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getDemoWorkspaceNavigation } from "@/features/demo/model/demo-navigation";
import { createDemoWorkspaceDocument } from "@/features/demo/model/demo-trip";
import { DemoCollaborationStatus } from "@/features/demo/ui/demo-collaboration-status";
import { DemoTripWorkspace } from "@/features/demo/ui/demo-trip-workspace";
import { DemoWorkspaceProvider } from "@/features/demo/ui/demo-workspace-provider";

vi.mock("@/features/map-sync/ui/google-itinerary-map", () => ({
  GoogleItineraryMap: ({ destination }: { destination: string }) => (
    <div aria-label={`${destination} 선택 일정 지도`} role="region" />
  ),
}));

const initialDocument = createDemoWorkspaceDocument({
  now: new Date("2026-12-13T03:00:00.000Z"),
  startDate: "2027-01-03",
});

function renderDemo(searchParams: { view?: string } = {}) {
  const user = userEvent.setup();

  render(
    <DemoWorkspaceProvider initialDocument={initialDocument}>
      <DemoCollaborationStatus />
      <DemoTripWorkspace
        initialNavigation={getDemoWorkspaceNavigation(
          searchParams,
          initialDocument.tripItinerary.itinerary.dayOrder,
        )}
      />
    </DemoWorkspaceProvider>,
  );

  return user;
}

// Each step schedules the next timer only after React commits, so advance in small slices.
async function advanceScene(milliseconds: number) {
  const sliceMs = 250;

  for (let elapsed = 0; elapsed < milliseconds; elapsed += sliceMs) {
    await act(async () => {
      vi.advanceTimersByTime(Math.min(sliceMs, milliseconds - elapsed));
    });
  }
}

function getPlaceCard(name: string) {
  const heading = screen.getByRole("heading", { level: 3, name });
  const card = heading.closest("article");

  if (!card) {
    throw new Error(`Expected ${name} to render inside a place card.`);
  }

  return card;
}

/** Moves the first stop down through its card menu without user-event, for fake-timer tests. */
function moveAirportDownWithMenu() {
  fireEvent.keyDown(screen.getByRole("button", { name: "제주국제공항 더 보기" }), { key: "Enter" });
  fireEvent.click(screen.getByRole("menuitem", { name: "아래로 이동" }));
}

function getTimelineHeadings() {
  return screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);
}

describe("DemoTripWorkspace", () => {
  const fetchMock = vi.fn(() => Promise.reject(new Error("The demo must not call the network.")));

  beforeEach(() => {
    window.history.replaceState(null, "", "/demo");
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockClear();
  });

  it("opens the sample itinerary without the settings workspace", () => {
    renderDemo();

    expect(screen.getByRole("region", { name: "체험 모드" })).toBeInTheDocument();
    expect(getTimelineHeadings().slice(0, 2)).toEqual(["제주국제공항", "해장국 골목"]);
    const tabs = screen.getByRole("navigation", { name: "여행 작업 공간" });

    expect(within(tabs).getAllByRole("button").map((tab) => tab.textContent)).toEqual([
      "개요",
      "일정",
      "준비하기",
      "경비",
    ]);
  });

  it("undoes, redoes, and resets local itinerary edits", async () => {
    const user = renderDemo();
    const undoButton = screen.getByRole("button", { name: "마지막 변경 실행 취소" });
    const redoButton = screen.getByRole("button", { name: "실행 취소한 변경 다시 적용" });

    expect(undoButton).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "제주국제공항 더 보기" }));
    await user.click(await screen.findByRole("menuitem", { name: "아래로 이동" }));
    await waitFor(() =>
      expect(getTimelineHeadings().slice(0, 2)).toEqual(["해장국 골목", "제주국제공항"]),
    );

    await user.click(undoButton);
    expect(getTimelineHeadings().slice(0, 2)).toEqual(["제주국제공항", "해장국 골목"]);

    await user.click(redoButton);
    expect(getTimelineHeadings().slice(0, 2)).toEqual(["해장국 골목", "제주국제공항"]);

    await user.click(screen.getByRole("button", { name: "처음 상태로" }));
    expect(getTimelineHeadings().slice(0, 2)).toEqual(["제주국제공항", "해장국 골목"]);
    expect(undoButton).toBeDisabled();
  });

  it("adds a place from the synthetic catalog without calling the network", async () => {
    const user = renderDemo();

    await user.click(screen.getByRole("button", { name: /2일차/ }));
    await user.click(screen.getByRole("button", { name: "장소 추가" }));
    const dialog = await screen.findByRole("dialog", { name: "장소를 일정에 추가" });

    await user.type(within(dialog).getByLabelText("장소 검색"), "협재");
    await user.click(await within(dialog).findByRole("button", { name: "협재해수욕장 정보 확인" }));
    const previewDialog = await screen.findByRole("dialog", { name: "협재해수욕장 정보 확인" });
    await user.click(within(previewDialog).getByRole("button", { name: "이 장소 선택" }));
    await user.click(within(dialog).getByRole("button", { name: "일정 추가" }));

    expect(screen.getByRole("heading", { name: "협재해수욕장" })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("generates a labeled sample AI draft locally", async () => {
    const user = renderDemo({ view: "overview" });

    await user.click(screen.getByRole("button", { name: "AI 동선 추천" }));
    await user.click(await screen.findByRole("button", { name: "AI 동선 만들기" }));

    expect(await screen.findByText("샘플 초안 · AI 미사용")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("deep-links demo views while keeping the default itinerary URL clean", async () => {
    const user = renderDemo({ view: "expenses" });

    expect(screen.getAllByText("렌터카 3일").length).toBeGreaterThan(0);

    const tabs = screen.getByRole("navigation", { name: "여행 작업 공간" });

    await user.click(within(tabs).getByRole("button", { name: "개요" }));
    expect(window.location.search).toBe("?view=overview");

    // The itinerary is the demo's default view, so it keeps the URL clean.
    await user.click(within(tabs).getByRole("button", { name: "일정" }));
    expect(window.location.search).toBe("");
  });

  describe("simulated collaborator", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    // user-event waits on timers internally, which stalls under fake timers; these interactions
    // are plain button presses, so synchronous fireEvent keeps the scene timing deterministic.
    it("joins, selects a card, and edits a note without moving the visitor", async () => {
      renderDemo();

      expect(screen.queryByText("민지님이 일정을 살펴보는 중")).not.toBeInTheDocument();

      await advanceScene(2_000);
      expect(screen.getByText("민지님이 일정을 살펴보는 중")).toBeInTheDocument();

      await advanceScene(3_000);
      expect(within(getPlaceCard("함덕해수욕장")).getByText("민지님이 이 장소를 확인 중")).toBeInTheDocument();

      await advanceScene(5_000);
      expect(within(getPlaceCard("비자림")).getByText(/입장 마감 17시/)).toBeInTheDocument();
      expect(screen.getByText(/민지님이 비자림 메모를 수정했어요/)).toBeInTheDocument();
      expect(window.location.search).toBe("");
      expect(screen.getByRole("button", { name: /1일차/ })).toHaveAttribute("aria-current", "date");
    });

    it("keeps the collaborator's edit when the visitor undoes their own change", async () => {
      renderDemo();

      moveAirportDownWithMenu();
      await advanceScene(10_000);
      expect(getTimelineHeadings().slice(0, 2)).toEqual(["해장국 골목", "제주국제공항"]);
      expect(within(getPlaceCard("비자림")).getByText(/입장 마감 17시/)).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "마지막 변경 실행 취소" }));

      expect(getTimelineHeadings().slice(0, 2)).toEqual(["제주국제공항", "해장국 골목"]);
      expect(within(getPlaceCard("비자림")).getByText(/입장 마감 17시/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "마지막 변경 실행 취소" })).toBeDisabled();
    });

    it("pauses and resumes the scene", async () => {
      renderDemo();

      fireEvent.click(screen.getByRole("button", { name: "가상 협업 일시정지" }));
      await advanceScene(20_000);
      expect(screen.queryByText("민지님이 일정을 살펴보는 중")).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "가상 협업 재생" }));
      await advanceScene(2_000);
      expect(screen.getByText("민지님이 일정을 살펴보는 중")).toBeInTheDocument();
    });

    it("restarts the scene from the beginning on reset", async () => {
      renderDemo();

      await advanceScene(10_000);
      expect(screen.getByText(/민지님이 비자림 메모를 수정했어요/)).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "처음 상태로" }));

      expect(screen.queryByText(/민지님이 비자림 메모를 수정했어요/)).not.toBeInTheDocument();
      expect(within(getPlaceCard("비자림")).queryByText(/입장 마감 17시/)).not.toBeInTheDocument();
      expect(screen.queryByText("민지님이 일정을 살펴보는 중")).not.toBeInTheDocument();
    });
  });
});
