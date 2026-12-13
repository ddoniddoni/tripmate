// Captures the real /demo screens used by the landing page and the README.
//
// The Google map is stubbed out and every crop excludes the map panel, so a run never spends
// map quota or touches the usage database. It is a manual tool, not part of any test suite:
//
//   npm run dev -- --port 3102
//   node scripts/capture-screenshots.mjs http://localhost:3102
//
// By default the images go where they are used:
//   - src/features/landing/assets: landing page screens, imported statically at build time
//   - src/app/opengraph-image.png: the landing hero as the social preview
//   - docs/images: README previews, feature cards and the mobile strip
// Pass a folder as the second argument to write every image there instead, so a trial run
// never replaces the committed ones.
import { mkdir } from "node:fs/promises";
import path from "node:path";

import { chromium } from "@playwright/test";

const [baseUrl = "http://localhost:3102", customOutputDir] = process.argv.slice(2);
const landingDir = customOutputDir ?? "src/features/landing/assets";
const readmeDir = customOutputDir ?? "docs/images";
const ogImagePath = customOutputDir
  ? path.join(customOutputDir, "opengraph-image.png")
  : "src/app/opengraph-image.png";

// Scene timing from src/features/demo/model/demo-collaborator-script.ts: the note edit lands
// at 10s, the Bijarim selection at 11.5s and the Camellia Hill comment at 16.5s.
const afterNoteEditMs = 12_500;
const afterCommentMs = 17_500;

const hideDevIndicator = "nextjs-portal { display: none !important; }";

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
  await page.addStyleTag({ content: hideDevIndicator });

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

function newDemoContext(browser, viewport) {
  return browser.newContext({
    colorScheme: "light",
    deviceScaleFactor: 2,
    locale: "ko-KR",
    reducedMotion: "reduce",
    timezoneId: "Asia/Seoul",
    viewport,
  });
}

/** Desktop crops for the landing page. Returns the image buffers for README composition. */
async function captureDesktopScreens(browser) {
  const context = await newDemoContext(browser, { height: 900, width: 1440 });
  const { page, startedAt } = await openDemo(context);
  const save = (name) => path.join(landingDir, `${name}.png`);
  const mapLeft = async () => (await requireBox(page.locator(".map-panel"))).x;
  const shots = {};

  // The first stops of day one, with travel time between them.
  const timelineList = page.locator(".timeline-list");
  await timelineList.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -24));
  const timelinePanel = await requireBox(page.locator(".timeline-panel"));
  const listTop = (await requireBox(timelineList)).y;
  shots.route = await page.screenshot({
    clip: {
      height: 560,
      width: (await mapLeft()) - timelinePanel.x,
      x: timelinePanel.x,
      y: listTop - 12,
    },
    path: save("route"),
  });

  // The last two stops of day one, with Minji's selection and freshly edited note on the
  // Bijarim card. The crop skips most of the empty time column so the cards stay legible.
  await waitUntil(startedAt, afterNoteEditMs, page);
  const placeCard = (name) => page.locator(".place-card").filter({ hasText: name }).first();
  await placeCard("비자림").evaluate((element) => element.scrollIntoView({ block: "end" }));
  await page.evaluate(() => window.scrollBy(0, 40));
  const heroTop = (await requireBox(placeCard("함덕해수욕장"))).y - 6;
  const bijarimBox = await requireBox(placeCard("비자림"));
  const heroLeft = timelinePanel.x + 64;
  shots.hero = await page.screenshot({
    clip: {
      height: bijarimBox.y + bijarimBox.height + 20 - heroTop,
      width: (await mapLeft()) - heroLeft,
      x: heroLeft,
      y: heroTop,
    },
    path: save("hero"),
  });

  // Minji's comment on the Camellia Hill suggestion for day three.
  await waitUntil(startedAt, afterCommentMs, page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("button", { name: /3일차/ }).click();
  const suggestionCard = page.locator(".place-suggestion-card");
  await suggestionCard.locator(".place-suggestion-discussion summary").click();
  shots.suggestion = await suggestionCard.screenshot({ path: save("suggestion") });

  // Place search inside the add dialog.
  await page.getByRole("button", { name: "장소 추가" }).click();
  const dialog = page.getByRole("dialog", { name: "장소를 일정에 추가" });
  await dialog.getByLabel("장소 검색").fill("해수욕장");
  await dialog
    .getByRole("button", { name: /정보 확인/ })
    .first()
    .waitFor();
  shots.search = await dialog.screenshot({ path: save("search") });
  await page.keyboard.press("Escape");

  // The settlement result.
  const workspaceNav = page.getByRole("navigation", { name: "여행 작업 공간" });
  await workspaceNav.getByRole("button", { name: "경비" }).click();
  shots.settlement = await page
    .locator(".expense-settlement-panel")
    .screenshot({ path: save("settlement") });

  await context.close();

  return shots;
}

/** Phone-sized views of the same workspace, as image buffers. */
async function captureMobileScreens(browser) {
  const context = await newDemoContext(browser, { height: 844, width: 390 });
  const { page, startedAt } = await openDemo(context);
  const shots = [];

  // Day one with Minji's selection on the Bijarim card.
  await waitUntil(startedAt, afterNoteEditMs, page);
  await page
    .locator(".place-card")
    .filter({ hasText: "비자림" })
    .first()
    .evaluate((element) => element.scrollIntoView({ block: "center" }));
  shots.push(await page.screenshot());

  const workspaceNav = page.getByRole("navigation", { name: "여행 작업 공간" });
  const demoBanner = page.getByRole("region", { name: "체험 모드" });

  for (const view of ["개요", "준비하기"]) {
    await workspaceNav.getByRole("button", { name: view }).click();
    // Start each view right below the demo banner, under the sticky trip header.
    await page.evaluate(() => window.scrollTo(0, 0));
    const bannerBox = await requireBox(demoBanner);
    const headerBox = await requireBox(page.locator("header").first());
    await page.evaluate(
      (top) => window.scrollTo(0, top),
      bannerBox.y + bannerBox.height - headerBox.height,
    );
    shots.push(await page.screenshot());
  }

  await context.close();

  return shots;
}

/** The landing hero at social-preview size, in the given color scheme. */
async function captureLandingPreview(browser, colorScheme, outputPath) {
  const context = await browser.newContext({
    colorScheme,
    locale: "ko-KR",
    reducedMotion: "reduce",
    viewport: { height: 630, width: 1200 },
  });
  const page = await context.newPage();

  // Images written earlier in the run trigger a dev-server rebuild; let it settle so a Fast
  // Refresh reload cannot wipe the adjustments below.
  await page.waitForTimeout(3_000);
  await page.goto(new URL("/", baseUrl).toString(), { waitUntil: "networkidle" });
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.addStyleTag({ content: hideDevIndicator });
  // Only the hero belongs in the preview, so drop everything that follows it from this copy
  // of the page; otherwise the next section's heading peeks in at the bottom edge.
  const removed = await page.evaluate(() => {
    const trailing = document.querySelectorAll(
      ".landing-main > :not(.landing-hero), .landing-footer",
    );
    trailing.forEach((element) => element.remove());
    return trailing.length;
  });

  if (removed === 0) {
    throw new Error("Could not find the landing sections that follow the hero.");
  }

  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: outputPath });
  await context.close();
}

/**
 * Lays screenshots out on a soft canvas so README images share one size and look. Images are
 * 2x captures, so the canvas is sized for a 2x display of its README width.
 */
async function composeCanvas(browser, images, outputPath, { height, layout, width }) {
  const page = await browser.newPage({ viewport: { height, width } });
  const imageTags = images
    .map((image) => `<img alt="" src="data:image/png;base64,${image.toString("base64")}">`)
    .join("");
  const imageRule =
    layout === "row"
      ? "img { height: 100%; width: auto; }"
      : "img { max-width: 100%; max-height: 100%; }";

  await page.setContent(`<!doctype html>
    <style>
      html, body { height: 100%; margin: 0; }
      body {
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 32px;
        padding: 44px;
        background: #f7f7f7;
      }
      img {
        min-width: 0;
        border-radius: 18px;
        box-shadow:
          0 0 0 1px rgb(0 0 0 / 7%),
          0 2px 6px rgb(0 0 0 / 4%),
          0 18px 40px rgb(34 34 34 / 12%);
      }
      ${imageRule}
    </style>
    ${imageTags}`);
  await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
  await page.screenshot({ path: outputPath });
  await page.close();
}

// Native controls such as date inputs follow the browser language, not the page locale.
const browser = await chromium.launch({ args: ["--lang=ko-KR"] });

try {
  await mkdir(landingDir, { recursive: true });
  await mkdir(readmeDir, { recursive: true });

  const desktop = await captureDesktopScreens(browser);
  const mobile = await captureMobileScreens(browser);
  const readme = (name) => path.join(readmeDir, `${name}.png`);
  const featureCard = { height: 600, layout: "single", width: 960 };

  await composeCanvas(browser, [desktop.search], readme("feature-search"), featureCard);
  await composeCanvas(browser, [desktop.route], readme("feature-day-plan"), featureCard);
  await composeCanvas(browser, [desktop.hero], readme("feature-collaboration"), featureCard);
  await composeCanvas(browser, [desktop.settlement], readme("feature-settlement"), featureCard);
  await composeCanvas(browser, mobile, readme("mobile"), {
    height: 840,
    layout: "row",
    width: 1200,
  });

  await captureLandingPreview(browser, "light", ogImagePath);
  await captureLandingPreview(browser, "dark", readme("preview-dark"));
} finally {
  await browser.close();
}
