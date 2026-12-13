"use client";

import Link from "next/link";

import { HistoryControls, type HistorySource } from "@/features/collaboration/ui/trip-history-controls";

type DemoBannerProps = {
  collaboratorActivity: string | null;
  collaboratorName: string;
  history: HistorySource;
  isCollaboratorFinished: boolean;
  isCollaboratorPaused: boolean;
  onReset: () => void;
  onToggleCollaboratorPaused: () => void;
};

export function DemoBanner({
  collaboratorActivity,
  collaboratorName,
  history,
  isCollaboratorFinished,
  isCollaboratorPaused,
  onReset,
  onToggleCollaboratorPaused,
}: DemoBannerProps) {
  return (
    <section aria-labelledby="demo-banner-heading" className="demo-banner">
      <div className="demo-banner-copy">
        <strong id="demo-banner-heading">체험 모드</strong>
        <p>
          로그인 없이 샘플 여행을 자유롭게 바꿔 보세요. 변경 내용은 이 탭에만 남고 저장되지 않아요.
        </p>
        <p aria-live="polite" className="demo-collaborator-activity" role="status">
          {collaboratorActivity ? (
            <>
              <span className="demo-collaborator-activity-label">방금</span>
              {collaboratorName}님이 {collaboratorActivity}
            </>
          ) : null}
        </p>
      </div>
      <div className="demo-banner-actions">
        {isCollaboratorFinished ? null : (
          <button
            aria-pressed={isCollaboratorPaused}
            className="demo-collaborator-toggle"
            onClick={onToggleCollaboratorPaused}
            type="button"
          >
            {isCollaboratorPaused ? "가상 협업 재생" : "가상 협업 일시정지"}
          </button>
        )}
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
