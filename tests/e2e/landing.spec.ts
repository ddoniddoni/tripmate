import { expect, test } from "@playwright/test";

test.describe("랜딩 페이지", () => {
  test("첫 화면에서 로그인 없이 샘플 여행판으로 들어간다", async ({ page }) => {
    await page.route("**/api/google-maps-access", (route) =>
      route.fulfill({
        body: JSON.stringify({ message: "E2E" }),
        contentType: "application/json",
        status: 503,
      }),
    );
    await page.goto("/");

    await expect(page).toHaveTitle("TripMate · 함께 만드는 여행 일정");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "단톡방에 흩어진 계획, 한 판에서 같이 정해요.",
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /opengraph-image/,
    );

    await page.getByRole("link", { name: "로그인 없이 체험하기" }).first().click();

    await expect(page).toHaveURL(/\/demo$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "셋이서 떠나는 봄 제주" }),
    ).toBeVisible();
  });

  test("로그인 링크로 로그인 화면에 간다", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("navigation", { name: "주요 메뉴" })
      .getByRole("link", { name: "로그인" })
      .click();

    await expect(page).toHaveURL(/\/login$/);
  });
});
