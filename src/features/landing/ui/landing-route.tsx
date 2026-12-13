import Image, { type StaticImageData } from "next/image";
import Link from "next/link";

import routeShot from "@/features/landing/assets/route.png";
import searchShot from "@/features/landing/assets/search.png";
import settlementShot from "@/features/landing/assets/settlement.png";
import suggestionShot from "@/features/landing/assets/suggestion.png";

type LandingStop = {
  /** Collaboration is the only stop about other people, so it alone uses the presence color. */
  accent: "primary" | "presence";
  alt: string;
  body: string;
  /** Crops of a larger screen get a frame; element captures already carry their own border. */
  framed: boolean;
  id: string;
  image: StaticImageData;
  label: string;
  marker: string;
  title: string;
};

const landingStops: readonly LandingStop[] = [
  {
    accent: "primary",
    alt: "장소를 일정에 추가하는 창. 해수욕장을 검색하자 함덕해수욕장과 협재해수욕장이 결과로 보인다.",
    body: "장소를 검색해 바로 일정에 넣어요. 아직 정하지 못한 곳은 후보로 남겨 두고 마음에 드는 곳에 표시해요.",
    framed: false,
    id: "collect",
    image: searchShot,
    label: "모으기",
    marker: "A",
    title: "가고 싶은 곳을 모아요",
  },
  {
    accent: "primary",
    alt: "1일차 일정표. 제주국제공항 10시, 해장국 골목 11시, 함덕해수욕장 13시 사이에 자동차 이동 시간과 여유 시간이 보인다.",
    body: "끌어서 순서를 바꾸고 다른 날로 옮겨요. 키보드로도 똑같이 움직일 수 있고, 장소 사이 이동 시간과 겹치는 일정을 바로 알려 줘요.",
    framed: true,
    id: "plan",
    image: routeShot,
    label: "동선 짜기",
    marker: "B",
    title: "하루 동선을 짜요",
  },
  {
    accent: "presence",
    alt: "후보 장소 카멜리아힐 카드. 준호와 민지가 가고 싶다고 표시했고, 두 사람이 남긴 의견이 열려 있다.",
    body: "누가 어떤 일정을 보고 있는지 표시되고, 고친 내용은 모두의 화면에 바로 반영돼요. 후보 장소에는 의견을 남기고, 실수했다면 되돌리면 돼요.",
    framed: false,
    id: "together",
    image: suggestionShot,
    label: "같이 고치기",
    marker: "C",
    title: "같이 보고 바로 고쳐요",
  },
  {
    accent: "primary",
    alt: "정산 결과. 지우는 158,000원을 받고, 민지는 52,000원, 준호는 106,000원을 보내면 된다는 송금 안내가 보인다.",
    body: "준비물을 나눠 맡아 체크하고, 함께 쓴 돈을 기록하면 누가 누구에게 얼마를 보내면 되는지 계산해 줘요.",
    framed: false,
    id: "wrap-up",
    image: settlementShot,
    label: "마무리",
    marker: "D",
    title: "출발 전 준비와 정산까지",
  },
];

export function LandingRoute() {
  return (
    <section className="landing-route" aria-labelledby="landing-route-heading">
      <header className="landing-section-heading">
        <span className="section-kicker">여행 준비의 동선</span>
        <h2 id="landing-route-heading">하루 일정처럼, 순서대로 이어져요.</h2>
      </header>

      <ol className="landing-stops">
        {landingStops.map((stop) => (
          <li className={`landing-stop landing-stop-${stop.accent}`} key={stop.id}>
            <span aria-hidden="true" className="landing-stop-marker">
              {stop.marker}
            </span>
            <div className="landing-stop-copy">
              <span className="landing-stop-label">{stop.label}</span>
              <h3>{stop.title}</h3>
              <p>{stop.body}</p>
            </div>
            <div className="landing-stop-media">
              <div
                className={stop.framed ? "landing-shot landing-shot-framed" : "landing-shot"}
                // Captures are taken at 2x, so half the pixel width is the on-screen UI size.
                style={{ maxWidth: `${stop.image.width / 2}px` }}
              >
                <Image
                  alt={stop.alt}
                  sizes={`(max-width: 980px) 88vw, ${Math.min(stop.image.width / 2, 520)}px`}
                  src={stop.image}
                />
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="landing-route-end">
        <span aria-hidden="true" className="landing-route-end-icon" />
        <div>
          <h2>이제 여러분 여행 차례예요</h2>
          <p>샘플 제주 여행에서 먼저 일정을 옮겨 보고, 마음에 들면 내 여행을 만들어 보세요.</p>
        </div>
        <div className="landing-actions">
          <Link className="landing-primary-link" href="/demo">
            로그인 없이 체험하기
          </Link>
          <Link className="landing-secondary-link" href="/login">
            로그인
          </Link>
        </div>
      </div>
    </section>
  );
}
