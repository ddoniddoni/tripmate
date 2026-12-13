import Link from "next/link";

import { LandingHero } from "@/features/landing/ui/landing-hero";
import { LandingRoute } from "@/features/landing/ui/landing-route";
import { BrandMark } from "@/shared/ui/brand-mark";
import { ThemeToggle } from "@/shared/ui/theme-toggle";

const repositoryUrl = "https://github.com/ddoniddoni/tripmate";
const caseStudyUrl = `${repositoryUrl}/blob/develop/docs/PORTFOLIO.md`;

const engineeringDecisions = [
  {
    body: "일정, 준비물, 경비를 Liveblocks 공유 문서에 두고 모든 변경을 검증된 도메인 함수로만 적용해요. 날짜를 넘나드는 이동도 변경 한 번으로 기록돼서 되돌리기가 꼬이지 않아요.",
    title: "동시에 고쳐도 일정이 꼬이지 않게",
  },
  {
    body: "dnd-kit으로 끄는 동안의 미리보기는 내 화면에만 두고, 손을 놓는 순간 한 번만 저장해요. 같은 이동을 키보드로도 할 수 있어요.",
    title: "끄는 동안에는 내 화면만 바뀌게",
  },
  {
    body: "Supabase 인증과 행 수준 보안으로 소유자, 편집자, 뷰어 권한을 데이터베이스에서 확인해요. 화면에서 버튼을 숨기는 건 보조 수단일 뿐이에요.",
    title: "권한은 서버가 확인하게",
  },
  {
    body: "지도, 장소 검색, 경로, AI 추천을 타입이 있는 어댑터 뒤에 두었어요. 테스트와 체험 모드에서는 비용이 들지 않는 가짜 구현으로 바꿔 끼워요.",
    title: "외부 서비스는 바꿔 끼울 수 있게",
  },
] as const;

const stack = [
  "Next.js App Router",
  "React 19",
  "TypeScript",
  "Liveblocks",
  "dnd-kit",
  "Supabase",
  "Google Maps",
  "Vitest",
  "Playwright",
] as const;

export function LandingPage() {
  return (
    <div className="landing-page">
      <header className="landing-nav">
        <Link aria-label="TripMate 홈" className="landing-nav-brand" href="/">
          <BrandMark />
        </Link>
        <nav aria-label="주요 메뉴" className="landing-nav-links">
          <Link href="/demo">체험하기</Link>
          <Link href="/login">로그인</Link>
          <ThemeToggle />
        </nav>
      </header>

      <main className="landing-main">
        <LandingHero />
        <LandingRoute />

        <section className="landing-engineering" aria-labelledby="landing-engineering-heading">
          <header className="landing-section-heading">
            <span className="section-kicker">만든 방법</span>
            <h2 id="landing-engineering-heading">이렇게 만들었어요.</h2>
            <p>
              개인 포트폴리오 프로젝트예요. 함께 고치는 화면에서 일정이 깨지지 않는 것을 가장
              중요하게 다뤘어요.
            </p>
          </header>
          <ul className="landing-decisions">
            {engineeringDecisions.map((decision) => (
              <li key={decision.title}>
                <h3>{decision.title}</h3>
                <p>{decision.body}</p>
              </li>
            ))}
          </ul>
          <div className="landing-engineering-footer">
            <ul aria-label="사용한 기술" className="landing-stack">
              {stack.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="landing-engineering-links">
              <a href={caseStudyUrl} rel="noreferrer" target="_blank">
                설계 문서 읽기
              </a>
              <a href={repositoryUrl} rel="noreferrer" target="_blank">
                GitHub 저장소
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <BrandMark compact />
        <p>TripMate · 함께 만드는 여행 일정 포트폴리오 프로젝트</p>
      </footer>
    </div>
  );
}
