import { devices, expect, test } from "@playwright/test";

test.use({ ...devices["Pixel 7"] });

test("모바일 체험 모드는 가로 스크롤 없이 일정과 지도 전환을 보여 준다", async ({ page }) => {
  await page.route("**/api/google-maps-access", (route) =>
    route.fulfill({ body: JSON.stringify({ message: "E2E" }), contentType: "application/json", status: 503 }),
  );
  await page.goto("/demo");

  await expect(page.getByRole("region", { name: "체험 모드" })).toBeVisible();
  await expect(page.getByRole("button", { name: "처음 상태로" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: "제주국제공항" })).toBeVisible();

  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
});

test("모바일 일정 카드는 장소 이름을 앞에 두고 편집 동작을 메뉴 하나에 모은다", async ({ page }) => {
  await page.route("**/api/google-maps-access", (route) =>
    route.fulfill({ body: JSON.stringify({ message: "E2E" }), contentType: "application/json", status: 503 }),
  );
  await page.goto("/demo");

  const airportCard = page.locator("article").filter({
    has: page.getByRole("heading", { level: 3, name: "제주국제공항" }),
  });
  await expect(airportCard).toBeVisible();
  // Only the drag handle, the menu and the title button remain on the card.
  await expect(airportCard.getByRole("button")).toHaveCount(3);

  // The title sits in the upper part of the card instead of below a row of controls.
  const cardBox = await airportCard.boundingBox();
  const titleBox = await airportCard.getByRole("heading", { level: 3 }).boundingBox();
  expect(cardBox).not.toBeNull();
  expect(titleBox).not.toBeNull();
  if (cardBox && titleBox) {
    expect(titleBox.y - cardBox.y).toBeLessThan(cardBox.height * 0.5);
  }

  await airportCard.getByRole("button", { name: "제주국제공항 더 보기" }).tap();
  await expect(page.getByRole("menuitem", { name: "수정" })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
});
