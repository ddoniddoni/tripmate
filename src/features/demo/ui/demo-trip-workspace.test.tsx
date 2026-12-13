// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getDemoWorkspaceNavigation } from "@/features/demo/model/demo-navigation";
import { createDemoWorkspaceDocument } from "@/features/demo/model/demo-trip";
import { DemoTripWorkspace } from "@/features/demo/ui/demo-trip-workspace";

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
    <DemoTripWorkspace
      initialDocument={initialDocument}
      initialNavigation={getDemoWorkspaceNavigation(
        searchParams,
        initialDocument.tripItinerary.itinerary.dayOrder,
      )}
    />,
  );

  return user;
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

    await user.click(screen.getByRole("button", { name: "제주국제공항 아래로 이동" }));
    expect(getTimelineHeadings().slice(0, 2)).toEqual(["해장국 골목", "제주국제공항"]);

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
});
