import { expect, test, type Page } from "@playwright/test";

const forbiddenRequestPattern =
  /\/api\/(place-search|place-details|directions|ai-itinerary|liveblocks-auth|trips)|liveblocks\.io|api\.openai\.com|places\.googleapis\.com|routes\.googleapis\.com|supabase\.co/;

// The demo may only meter a Google map load. Stub it so the suite never reaches Google or the
// usage database, and record every other request to prove the demo stays provider-free.
async function openDemo(page: Page, path = "/demo") {
  const forbiddenRequests: string[] = [];

  page.on("request", (request) => {
    if (forbiddenRequestPattern.test(request.url())) {
      forbiddenRequests.push(request.url());
    }
  });
  await page.route("**/api/google-maps-access", (route) =>
    route.fulfill({
      body: JSON.stringify({ message: "E2E에서는 지도를 불러오지 않아요." }),
      contentType: "application/json",
      status: 503,
    }),
  );
  await page.route("https://maps.googleapis.com/**", (route) => route.abort());
  await page.goto(path);

  return forbiddenRequests;
}

function timelineHeadings(page: Page) {
  return page.getByRole("region", { name: "제주도 일정" }).getByRole("heading", { level: 3 });
}

test.describe("로그인 없는 체험 모드", () => {
  test("로그인 화면에서 샘플 여행판으로 바로 들어간다", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "로그인 없이 체험하기" }).click();

    await expect(page).toHaveURL(/\/demo$/);
    await expect(page.getByRole("heading", { level: 1, name: "셋이서 떠나는 봄 제주" })).toBeVisible();
    await expect(page.getByRole("region", { name: "체험 모드" })).toBeVisible();
  });

  test("키보드로 일정 순서를 바꾸고 되돌린 뒤 처음 상태로 돌아간다", async ({ page }) => {
    const forbiddenRequests = await openDemo(page);
    const headings = timelineHeadings(page);

    await expect(headings.nth(0)).toHaveText("제주국제공항");

    await page.getByRole("button", { name: "제주국제공항 순서 이동" }).focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Space");

    await expect(headings.nth(0)).toHaveText("해장국 골목");
    await expect(headings.nth(1)).toHaveText("제주국제공항");

    await page.getByRole("button", { name: "마지막 변경 실행 취소" }).click();
    await expect(headings.nth(0)).toHaveText("제주국제공항");

    // The card menu also works from the keyboard. The disabled "위로 이동" is skipped.
    await page.getByRole("button", { name: "제주국제공항 더 보기" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem", { name: "아래로 이동" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(headings.nth(0)).toHaveText("해장국 골목");
    await expect(page.getByRole("button", { name: "제주국제공항 더 보기" })).toBeFocused();
    await page.getByRole("button", { name: "처음 상태로" }).click();
    await expect(headings.nth(0)).toHaveText("제주국제공항");

    expect(forbiddenRequests).toEqual([]);
  });

  test("샘플 장소를 검색해 다른 날짜에 추가한다", async ({ page }) => {
    const forbiddenRequests = await openDemo(page);

    await page.getByRole("button", { name: /2일차/ }).click();
    await page.getByRole("button", { name: "장소 추가" }).click();

    const dialog = page.getByRole("dialog", { name: "장소를 일정에 추가" });
    await dialog.getByLabel("장소 검색").fill("협재");
    await dialog.getByRole("button", { name: "협재해수욕장 정보 확인" }).click();
    await page
      .getByRole("dialog", { name: "협재해수욕장 정보 확인" })
      .getByRole("button", { name: "이 장소 선택" })
      .click();
    await dialog.getByRole("button", { name: "일정 추가" }).click();

    await expect(timelineHeadings(page).filter({ hasText: "협재해수욕장" })).toBeVisible();
    await expect(page).toHaveURL(/day=demo-day-2/);
    expect(forbiddenRequests).toEqual([]);
  });

  test("개요·준비하기·경비 탭을 오가며 샘플 데이터를 보여 준다", async ({ page }) => {
    const forbiddenRequests = await openDemo(page);
    const tabs = page.getByRole("navigation", { name: "여행 작업 공간" });

    await expect(tabs.getByRole("button", { name: "설정" })).toHaveCount(0);

    await tabs.getByRole("button", { name: "준비하기" }).click();
    await expect(page.getByText("우도 배편 시간 확인").first()).toBeVisible();

    await tabs.getByRole("button", { name: "경비" }).click();
    await expect(page.getByText("렌터카 3일").first()).toBeVisible();

    await tabs.getByRole("button", { name: "개요" }).click();
    await page.getByRole("button", { name: "AI 동선 추천" }).click();
    await page.getByRole("button", { name: "AI 동선 만들기" }).click();
    await expect(page.getByText("샘플 초안 · AI 미사용")).toBeVisible();

    expect(forbiddenRequests).toEqual([]);
  });

  test("데스크톱 경비 탭은 지출 기록 옆에 정산 결과를 둔다", async ({ page }) => {
    await openDemo(page);
    await page.getByRole("navigation", { name: "여행 작업 공간" }).getByRole("button", { name: "경비" }).click();

    const ledgerBox = await page.getByRole("region", { name: "함께 쓴 돈" }).boundingBox();
    const settlementBox = await page
      .getByRole("complementary", { name: "이렇게 보내면 끝나요." })
      .boundingBox();

    expect(ledgerBox).not.toBeNull();
    expect(settlementBox).not.toBeNull();
    expect(settlementBox?.x ?? 0).toBeGreaterThan((ledgerBox?.x ?? 0) + (ledgerBox?.width ?? 0));
  });
});

test.describe("체험 모드의 가상 협업자", () => {
  test("민지가 접속해 카드를 확인하고 메모를 고쳐도 내 화면과 되돌리기는 유지된다", async ({ page }) => {
    const forbiddenRequests = await openDemo(page);
    const bijarimCard = page.locator("article").filter({
      has: page.getByRole("heading", { level: 3, name: "비자림" }),
    });

    await page.getByRole("button", { name: "제주국제공항 더 보기" }).click();
    await page.getByRole("menuitem", { name: "아래로 이동" }).click();

    await expect(page.getByText("민지님이 일정을 살펴보는 중")).toBeVisible({ timeout: 5_000 });
    await expect(page.getByText("민지님이 이 장소를 확인 중")).toBeVisible({ timeout: 6_000 });
    await expect(bijarimCard.getByText(/입장 마감 17시/)).toBeVisible({ timeout: 8_000 });
    await expect(page.getByText(/민지님이 비자림 메모를 수정했어요/)).toBeVisible();

    await page.getByRole("button", { name: "마지막 변경 실행 취소" }).click();

    await expect(timelineHeadings(page).nth(0)).toHaveText("제주국제공항");
    await expect(bijarimCard.getByText(/입장 마감 17시/)).toBeVisible();
    await expect(page).toHaveURL(/\/demo$/);
    expect(forbiddenRequests).toEqual([]);
  });

  test("가상 협업을 일시정지하면 장면이 진행되지 않는다", async ({ page }) => {
    await openDemo(page);

    await page.getByRole("button", { name: "가상 협업 일시정지" }).click();
    await page.waitForTimeout(3_000);
    await expect(page.getByText("민지님이 일정을 살펴보는 중")).toHaveCount(0);

    await page.getByRole("button", { name: "가상 협업 재생" }).click();
    await expect(page.getByText("민지님이 일정을 살펴보는 중")).toBeVisible({ timeout: 5_000 });
  });
});

test.describe("넓은 화면의 편집 레이아웃", () => {
  test.use({ viewport: { width: 1440, height: 800 } });

  test("일정을 내려도 날짜 목록과 지도 패널이 화면에 붙어 있다", async ({ page }) => {
    await openDemo(page);

    const daySidebar = page.getByRole("complementary", { name: "여행 날짜" });
    const mapPanel = page.locator("#itinerary-map-panel");

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

    for (const panel of [daySidebar, mapPanel]) {
      await expect
        .poll(async () => {
          const box = await panel.boundingBox();
          return box ? { bottom: Math.round(box.y + box.height), top: Math.round(box.y) } : null;
        })
        .toEqual({ bottom: 800, top: 0 });
    }
  });
});
