// Captures the real /demo screens used on the landing page.
//
// The Google map is stubbed out and every crop excludes the map panel, so a run never spends
// map quota or touches the usage database. It is a manual tool, not part of any test suite:
//
//   npm run dev -- --port 3102
//   node scripts/capture-landing-screenshots.mjs http://localhost:3102
//
// Images are written to src/features/landing/assets unless a second argument names another
// folder. The landing page imports them statically, so their sizes are read at build time.
// The last step captures the landing hero as src/app/opengraph-image.png (or into that folder).
import { mkdir } from "node:fs/promises";
import path from "node:path";

import { chromium } from "@playwright/test";

const [baseUrl = "http://localhost:3102", customOutputDir] = process.argv.slice(2);
const outputDir = customOutputDir ?? "src/features/landing/assets";
// A custom folder receives every image, so a trial run never replaces the committed ones.
const ogImagePath = customOutputDir
  ? path.join(customOutputDir, "opengraph-image.png")
  : "src/app/opengraph-image.png";

// Scene timing from src/features/demo/model/demo-collaborator-script.ts: the note edit lands
// at 10s, the Bijarim selection at 11.5s and the Camellia Hill comment at 16.5s.
const afterNoteEditMs = 12_500;
const afterCommentMs = 17_500;

async function openDemo(context) {
  const page = await context.newPage();

  await page.route("**/api/google-maps-access", (route) =>
    route.fulfill({
      body: JSON.stringify({ message: "Screenshots do not load the map." }),
      contentType: "application/json",
      status: 503,
    }),
  );
  await page.route("https://maps.googleapis.com/**", (route) => route.abort());
  await page.goto(new URL("/demo", baseUrl).toString());
  await page.getByRole("heading", { level: 1, name: "셋이서 떠나는 봄 제주" }).waitFor();
  // Hide the Next.js development indicator so it never appears in a capture.
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });

  return { page, startedAt: Date.now() };
}

async function waitUntil(startedAt, elapsedMs, page) {
  const remaining = elapsedMs - (Date.now() - startedAt);

  if (remaining > 0) {
    await page.waitForTimeout(remaining);
  }
}

async function requireBox(locator) {
  const box = await locator.boundingBox();

  if (!box) {
    throw new Error(`Element is not visible: ${locator}`);
  }

  return box;
}

const browser = await chromium.launch();

try {
  await mkdir(outputDir, { recursive: true });

  const context = await browser.newContext({
    colorScheme: "light",
    deviceScaleFactor: 2,
    locale: "ko-KR",
    reducedMotion: "reduce",
    timezoneId: "Asia/Seoul",
    viewport: { height: 900, width: 1440 },
  });
  const { page, startedAt } = await openDemo(context);
  const save = (name) => path.join(outputDir, `${name}.png`);
  const mapLeft = async () => (await requireBox(page.locator(".map-panel"))).x;

  // B: the first stops of day one, with travel time between them.
  const timelineList = page.locator(".timeline-list");
  await timelineList.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -24));
  const timelinePanel = await requireBox(page.locator(".timeline-panel"));
  const listTop = (await requireBox(timelineList)).y;
  await page.screenshot({
    clip: {
      height: 560,
      width: (await mapLeft()) - timelinePanel.x,
      x: timelinePanel.x,
      y: listTop - 12,
    },
    path: save("route"),
  });

  // Hero: the last two stops of day one, with Minji's selection and freshly edited note on
  // the Bijarim card. The crop skips most of the empty time column so the cards stay legible.
  await waitUntil(startedAt, afterNoteEditMs, page);
  const placeCard = (name) => page.locator(".place-card").filter({ hasText: name }).first();
  await placeCard("비자림").evaluate((element) => element.scrollIntoView({ block: "end" }));
  await page.evaluate(() => window.scrollBy(0, 40));
  const heroTop = (await requireBox(placeCard("함덕해수욕장"))).y - 6;
  const bijarimBox = await requireBox(placeCard("비자림"));
  const heroLeft = timelinePanel.x + 64;
  await page.screenshot({
    clip: {
      height: bijarimBox.y + bijarimBox.height + 20 - heroTop,
      width: (await mapLeft()) - heroLeft,
      x: heroLeft,
      y: heroTop,
    },
    path: save("hero"),
  });

  // C: Minji's comment on the Camellia Hill suggestion for day three.
  await waitUntil(startedAt, afterCommentMs, page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("button", { name: /3일차/ }).click();
  const suggestionCard = page.locator(".place-suggestion-card");
  await suggestionCard.locator(".place-suggestion-discussion summary").click();
  await suggestionCard.screenshot({ path: save("suggestion") });

  // A: place search inside the add dialog.
  await page.getByRole("button", { name: "장소 추가" }).click();
  const dialog = page.getByRole("dialog", { name: "장소를 일정에 추가" });
  await dialog.getByLabel("장소 검색").fill("해수욕장");
  await dialog
    .getByRole("button", { name: /정보 확인/ })
    .first()
    .waitFor();
  await dialog.screenshot({ path: save("search") });
  await page.keyboard.press("Escape");

  const workspaceNav = page.getByRole("navigation", { name: "여행 작업 공간" });

  // D: the settlement result.
  await workspaceNav.getByRole("button", { name: "경비" }).click();
  await page.locator(".expense-settlement-panel").screenshot({ path: save("settlement") });

  await context.close();

  // Social preview: the landing hero itself, captured after the screens above are in place.
  const ogContext = await browser.newContext({
    colorScheme: "light",
    locale: "ko-KR",
    reducedMotion: "reduce",
    viewport: { height: 630, width: 1200 },
  });
  const ogPage = await ogContext.newPage();
  // The images written above trigger a dev-server rebuild; let it settle so a Fast Refresh
  // reload cannot wipe the adjustments below.
  await ogPage.waitForTimeout(3_000);
  await ogPage.goto(new URL("/", baseUrl).toString(), { waitUntil: "networkidle" });
  await ogPage.getByRole("heading", { level: 1 }).waitFor();
  await ogPage.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  // Only the hero belongs in the preview, so drop everything that follows it from this copy
  // of the page; otherwise the next section's heading peeks in at the bottom edge.
  const removed = await ogPage.evaluate(() => {
    const trailing = document.querySelectorAll(
      ".landing-main > :not(.landing-hero), .landing-footer",
    );
    trailing.forEach((element) => element.remove());
    return trailing.length;
  });

  if (removed === 0) {
    throw new Error("Could not find the landing sections that follow the hero.");
  }

  await ogPage.evaluate(() => document.fonts.ready);
  await ogPage.screenshot({ path: ogImagePath });
  await ogContext.close();
} finally {
  await browser.close();
}
