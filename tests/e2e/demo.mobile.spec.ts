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
