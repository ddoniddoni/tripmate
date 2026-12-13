<div align="center">

# TripMate

### 함께 계획하고, 같은 여행을 기대하는 방법

친구들과 한 화면에서 일정을 만들고, 장소·준비물·공동 경비까지 정리하는<br />
**실시간 협업 여행 플래너**

[![Live Demo](https://img.shields.io/badge/Live-Demo-FF385C?style=for-the-badge&logo=vercel&logoColor=white)](https://tripmate-xi-six.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16-111111?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Portfolio](https://img.shields.io/badge/Portfolio-Project-222222?style=for-the-badge)](https://github.com/ddoniddoni/tripmate)

**[로그인 없이 체험하기](https://tripmate-xi-six.vercel.app/demo)** · [서비스 열기](https://tripmate-xi-six.vercel.app) · [개발 포트폴리오](docs/PORTFOLIO.md) · [기능 살펴보기](#핵심-경험)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/preview-dark.png" />
  <img src="src/app/opengraph-image.png" alt="TripMate 첫 화면. 제주 여행 일정표에서 가상 멤버 민지가 비자림 메모를 고치는 장면" width="820" />
</picture>

</div>

---

## 여행 계획의 대화가, 실제 일정이 되기까지

여행 준비는 보통 단체 채팅방에서 시작하지만, 맛집 링크와 의견은 금세 흩어집니다.
TripMate는 **장소를 찾고, 일정으로 옮기고, 함께 조정하는 과정**을 하나의 여행판에 담았습니다.

<table>
  <tr>
    <td width="33%" align="center"><strong>📍 발견</strong><br /><sub>가고 싶은 장소를 찾고 후보로 남겨요.</sub></td>
    <td width="33%" align="center"><strong>🗓️ 설계</strong><br /><sub>날짜와 시간에 맞춰 하루의 흐름을 만들어요.</sub></td>
    <td width="33%" align="center"><strong>🤝 완성</strong><br /><sub>친구들과 같은 계획을 보며 함께 결정해요.</sub></td>
  </tr>
</table>

## 핵심 경험

| 여행을 준비하는 순간 | TripMate가 하는 일 |
| --- | --- |
| **“여기 가보고 싶어.”** | Google Places 검색으로 장소를 찾고, 주소·좌표가 포함된 일정 카드로 추가합니다. |
| **“이건 둘째 날이 더 낫겠다.”** | 드래그 앤 드롭으로 같은 날 안에서 순서를 바꾸거나 다른 날짜로 이동합니다. |
| **“동선이 괜찮을까?”** | 타임라인 선택과 지도 마커를 양방향으로 연결하고, 확정된 순서로 이동 경로를 표시합니다. |
| **“같이 정하자.”** | 가입된 계정을 편집자·보기 전용으로 초대하고, 알림에서 수락·거절한 뒤 함께 계획합니다. |
| **“출발 전에 뭐 챙기지?”** | 담당자와 상태를 갖춘 준비물 체크리스트, 공동 경비와 정산 가이드를 한곳에서 관리합니다. |

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/feature-search.png" alt="장소를 일정에 추가하는 창. 해수욕장을 검색하자 함덕해수욕장과 협재해수욕장이 결과로 보인다." />
      <br /><strong>장소 찾기</strong><br /><sub>검색 결과를 고르면 주소와 좌표가 담긴 일정 카드가 돼요.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/feature-day-plan.png" alt="1일차 일정표. 제주국제공항, 해장국 골목, 함덕해수욕장 사이에 자동차 이동 시간과 여유 시간이 보인다." />
      <br /><strong>하루 동선</strong><br /><sub>장소 사이 이동 시간과 여유를 보며 순서를 조정해요.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/feature-collaboration.png" alt="비자림 일정 카드에 민지님이 이 장소를 확인 중이라는 표시와 민지님이 방금 고친 메모가 보인다." />
      <br /><strong>함께 편집</strong><br /><sub>누가 어떤 일정을 보고 있는지, 무엇을 고쳤는지 바로 보여요.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/feature-settlement.png" alt="정산 결과. 지우는 158,000원을 받고, 민지는 52,000원, 준호는 106,000원을 보내면 된다는 송금 안내." />
      <br /><strong>정산</strong><br /><sub>함께 쓴 돈을 기록하면 누가 누구에게 얼마를 보낼지 계산해요.</sub>
    </td>
  </tr>
</table>

<sub>모든 화면은 로그인 없는 체험 모드(<code>/demo</code>)의 실제 화면입니다. 지도 영역은 캡처에서 제외했습니다.</sub>

### 계획을 바꿔도 불안하지 않게

- 일정 추가·수정·복제·삭제와 날짜 간 이동
- 변경 한 번을 한 단계로 되돌리는 Undo / Redo
- 겹치는 일정과 이동 시간에 대한 비차단 안내
- 연결 중·재연결 중·오프라인·읽기 전용 상태를 분명하게 표시
- 데스크톱 3열 편집 화면과 모바일 친화적 화면 전환
- 선택한 테마를 기억하는 라이트 / 다크 모드

<p align="center">
  <img src="docs/images/mobile.png" alt="모바일 화면 세 개. 민지님이 확인 중인 비자림 일정, 여행 개요, 준비물 체크리스트가 하단 탭과 함께 보인다." width="820" />
</p>

### AI로 시작하고, 팀과 완성하기

여행지와 취향을 바탕으로 AI가 하루별 동선 초안을 제안합니다. 초안은 정답이 아니라 출발점입니다. 장소 검색, 시간 조정, 팀원의 의견으로 실제 여행에 맞는 일정으로 다듬을 수 있습니다.

## 로그인 없이 체험하기

[`/demo`](https://tripmate-xi-six.vercel.app/demo)에서 회원가입 없이 샘플 제주 여행판을 바로 열 수 있습니다.
첫 화면(`/`)은 로그인하지 않은 방문자에게 실제 체험 화면으로 만든 서비스 소개를 보여 주고, 로그인한 사용자는 바로 내 여행 목록으로 이동합니다.

- 일정 추가·수정·삭제, 드래그 앤 드롭, 되돌리기 / 다시 실행
- 가상 멤버 "민지"가 접속해 카드를 확인하고 메모·의견을 남기는 실시간 협업 장면(일시정지 가능)
- 준비물 체크리스트, 공동 경비와 정산, 여행 브리핑, AI 동선 샘플 초안
- 변경 내용은 브라우저 탭에만 남고 저장되지 않으며, `처음 상태로`로 언제든 초기화할 수 있습니다.
- 장소 검색·이동 경로·AI 초안은 체험용 샘플 데이터로 동작해 외부 유료 API를 호출하지 않습니다.

## 1분 사용 흐름

```text
이메일·비밀번호 회원가입 / 로그인
        ↓
여행 이름 · 기간 · 목적지로 여행판 생성
        ↓
장소 검색 → 날짜별 일정에 추가 → 드래그로 순서 조정
        ↓
지도와 이동 경로로 동선 확인
        ↓
계정 초대 → 알림에서 수락 → 준비물 · 공동 경비까지 함께 정리
```

## 어떻게 함께 동작하나요?

```mermaid
flowchart LR
  U[여행자] --> W[Next.js App]
  W --> S[Supabase\n인증 · 여행 메타데이터 · 권한]
  W --> L[Liveblocks\n공동 일정 · Presence · Undo/Redo]
  W --> G[Google Maps Platform\n장소 · 지도 · 경로]
  W --> A[OpenAI\n일정 초안 선택 기능]
```

| 영역 | 역할 |
| --- | --- |
| **Supabase** | 이메일·비밀번호 인증, 여행·멤버십·초대 데이터, Row Level Security 기반 권한 관리 |
| **Liveblocks** | 여러 사람이 동시에 다루는 일정·준비물·경비 상태와 접속 상태, 변경 이력 |
| **Google Maps Platform** | 장소 검색·상세 정보, 지도 렌더링, 일정 순서 기반 경로 계산 |
| **OpenAI** | 선택적으로 사용하는 여행 동선 초안 생성 |

## 기술 스택

| 분야 | 사용 기술 |
| --- | --- |
| Framework | Next.js 16 App Router, React 19, TypeScript |
| UI | CSS, Radix UI, Pretendard |
| Form & Validation | React Hook Form, Zod |
| Drag & Drop | dnd-kit |
| Collaboration | Liveblocks Storage, Presence, History |
| Authentication & Data | Supabase SSR, PostgreSQL, RLS |
| Maps | Google Maps JavaScript API, Places API (New), Routes API |
| Testing | Vitest, React Testing Library, Playwright |
| Deployment | Vercel |

## 프로젝트 구조

```text
src/
├── app/        # 라우트, 레이아웃, Route Handler
├── features/   # 일정 편집, 지도, 협업, 공유, 경비 등 사용자 기능
├── entities/   # Trip, Itinerary, Place 등 도메인 모델과 규칙
└── shared/     # Supabase 클라이언트, 설정, 공용 UI와 유틸리티
```

의존성은 `app → features → entities → shared` 방향을 지키며, 각 상태는 한 곳에서만 관리합니다. 자세한 설계 원칙은 [Engineering Guide](docs/TRIPMATE_ENGINEERING_GUIDE.md)를 참고하세요.

## 보안과 데이터 원칙

- 공개 클라이언트 키와 서버 권한 키를 분리해 민감한 권한이 브라우저에 노출되지 않도록 설계했습니다.
- Supabase 공개 테이블은 RLS를 사용하며, UI 표시 여부와 별개로 서버에서 멤버십·역할 권한을 확인합니다.
- 여행 초대와 개인 여행 정보는 수신자·멤버만 확인할 수 있도록 제한합니다.

---

<div align="center">

**여행 전의 대화를, 출발이 기다려지는 계획으로.**

[TripMate 시작하기](https://tripmate-xi-six.vercel.app) · [GitHub 저장소](https://github.com/ddoniddoni/tripmate)

</div>
