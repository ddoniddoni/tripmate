// @vitest-environment jsdom

import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LandingPage } from "@/features/landing/ui/landing-page";

// next/image needs build-time image metadata, so tests render a plain img with the same alt.
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element -- test stand-in for next/image
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

describe("LandingPage", () => {
  it("leads visitors into the login-free demo and to sign in", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "단톡방에 흩어진 계획, 한 판에서 같이 정해요.",
      }),
    ).toBeInTheDocument();

    const demoLinks = screen.getAllByRole("link", {
      name: "로그인 없이 체험하기",
    });
    expect(demoLinks).toHaveLength(2);
    demoLinks.forEach((link) => expect(link).toHaveAttribute("href", "/demo"));

    expect(screen.getByRole("link", { name: "내 여행 시작하기" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(
      within(screen.getByRole("navigation", { name: "주요 메뉴" })).getByRole("link", {
        name: "체험하기",
      }),
    ).toHaveAttribute("href", "/demo");
  });

  it("walks through the four planning stops in order, each with a described screenshot", () => {
    render(<LandingPage />);

    const route = screen.getByRole("region", {
      name: "하루 일정처럼, 순서대로 이어져요.",
    });
    const stops = within(within(route).getByRole("list")).getAllByRole("listitem");

    expect(
      stops.map((stop) => within(stop).getByRole("heading", { level: 3 }).textContent),
    ).toEqual([
      "가고 싶은 곳을 모아요",
      "하루 동선을 짜요",
      "같이 보고 바로 고쳐요",
      "출발 전 준비와 정산까지",
    ]);
    stops.forEach((stop) => {
      expect(within(stop).getByRole("img").getAttribute("alt")?.length).toBeGreaterThan(10);
    });
  });

  it("opens the repository and case study without leaking the referrer", () => {
    render(<LandingPage />);

    for (const name of ["설계 문서 읽기", "GitHub 저장소"]) {
      const link = screen.getByRole("link", { name });

      expect(link.getAttribute("href")).toMatch(/^https:\/\/github\.com\/ddoniddoni\/tripmate/);
      expect(link).toHaveAttribute("rel", "noreferrer");
    }
  });
});
