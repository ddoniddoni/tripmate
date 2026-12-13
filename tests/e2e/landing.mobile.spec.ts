import { devices, expect, test } from "@playwright/test";

test.use({ ...devices["Pixel 7"] });

test("모바일 랜딩 페이지는 가로 스크롤 없이 체험 진입 버튼을 보여 준다", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("link", { name: "로그인 없이 체험하기" }).first()).toBeVisible();
  await page
    .getByRole("heading", { level: 2, name: "이렇게 만들었어요." })
    .scrollIntoViewIfNeeded();

  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
});
