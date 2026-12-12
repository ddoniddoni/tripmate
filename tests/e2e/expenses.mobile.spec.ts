import { devices, expect, test, type Locator } from "@playwright/test";

test.use({ ...devices["Pixel 7"] });

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();

  expect(box).not.toBeNull();

  return box ?? { height: 0, width: 0, x: 0, y: 0 };
}

test("모바일 경비 탭은 지출 기록과 정산 결과를 화면 폭에 맞춰 한 열로 쌓는다", async ({ page }) => {
  await page.route("**/api/google-maps-access", (route) =>
    route.fulfill({ body: JSON.stringify({ message: "E2E" }), contentType: "application/json", status: 503 }),
  );
  await page.goto("/demo");
  await page.getByRole("navigation", { name: "여행 작업 공간" }).getByRole("button", { name: "경비" }).click();

  const ledger = page.getByRole("region", { name: "함께 쓴 돈" });
  const settlement = page.getByRole("complementary", { name: "이렇게 보내면 끝나요." });
  await expect(ledger).toBeVisible();
  await expect(settlement).toBeVisible();

  const viewportWidth = page.viewportSize()?.width ?? 0;
  const ledgerBox = await boxOf(ledger);
  const settlementBox = await boxOf(settlement);
  const submitBox = await boxOf(page.getByRole("button", { name: "지출 기록하기" }));

  // A squeezed two-column grid left the ledger about 100px wide beside the settlement panel.
  expect(ledgerBox.width).toBeGreaterThan(viewportWidth * 0.8);
  expect(submitBox.width).toBeGreaterThan(viewportWidth * 0.7);
  expect(Math.abs(settlementBox.x - ledgerBox.x)).toBeLessThan(2);
  expect(Math.abs(settlementBox.width - ledgerBox.width)).toBeLessThan(2);

  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
});
