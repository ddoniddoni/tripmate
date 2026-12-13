import Image from "next/image";
import Link from "next/link";

import heroShot from "@/features/landing/assets/hero.png";

export function LandingHero() {
  return (
    <section className="landing-hero" aria-labelledby="landing-hero-heading">
      <div className="landing-hero-copy">
        <span className="section-kicker">함께 만드는 여행 일정</span>
        <h1 id="landing-hero-heading">
          <span className="landing-hero-line">단톡방에 흩어진 계획,</span>{" "}
          <span className="landing-hero-line">한 판에서 같이 정해요.</span>
        </h1>
        <p className="landing-lede">
          가고 싶은 곳을 모으고, 하루 동선을 짜고, 친구가 고치는 모습을 바로 확인하세요. 출발 전
          준비물과 정산까지 한곳에서 끝나요.
        </p>
        <div className="landing-actions">
          <Link className="landing-primary-link" href="/demo">
            로그인 없이 체험하기
          </Link>
          <Link className="landing-secondary-link" href="/login">
            내 여행 시작하기
          </Link>
        </div>
        <p className="landing-hero-note">
          가입하지 않아도 샘플 제주 여행을 직접 고쳐 볼 수 있어요. 바꾼 내용은 저장되지 않아요.
        </p>
      </div>

      <figure className="landing-hero-figure">
        <div className="landing-shot landing-shot-framed landing-hero-shot">
          <Image
            alt="제주 여행 1일차 일정표의 함덕해수욕장과 비자림. 비자림 카드에 민지님이 이 장소를 확인 중이라는 표시와 방금 고친 메모가 보인다."
            placeholder="empty"
            preload
            sizes="(max-width: 980px) 92vw, 640px"
            src={heroShot}
          />
        </div>
        {/* The chips repeat real status lines from the demo header and banner, which sit
            outside this crop, so the hero still shows who is editing. */}
        <p aria-hidden="true" className="landing-chip landing-chip-presence">
          <span className="landing-chip-avatar">민</span>
          민지님이 일정을 살펴보는 중
        </p>
        <p aria-hidden="true" className="landing-chip landing-chip-activity">
          <span className="landing-chip-label">방금</span>
          민지님이 비자림 메모를 수정했어요
        </p>
        <figcaption className="sr-only">
          체험 모드에서 가상 협업자 민지님이 일정을 함께 보고 메모를 고치는 장면
        </figcaption>
      </figure>
    </section>
  );
}
