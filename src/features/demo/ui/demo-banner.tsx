"use client";

import Link from "next/link";

import { HistoryControls, type HistorySource } from "@/features/collaboration/ui/trip-history-controls";

type DemoBannerProps = {
  history: HistorySource;
  onReset: () => void;
};

export function DemoBanner({ history, onReset }: DemoBannerProps) {
  return (
    <section aria-labelledby="demo-banner-heading" className="demo-banner">
      <div className="demo-banner-copy">
        <strong id="demo-banner-heading">체험 모드</strong>
        <p>
          로그인 없이 샘플 여행을 자유롭게 바꿔 보세요. 변경 내용은 이 탭에만 남고 저장되지 않아요.
        </p>
      </div>
      <div className="demo-banner-actions">
        <HistoryControls canEditItinerary history={history} />
        <button className="demo-reset-button" onClick={onReset} type="button">
          처음 상태로
        </button>
        <Link className="demo-start-link" href="/login">
          내 여행 만들기
        </Link>
      </div>
    </section>
  );
}
