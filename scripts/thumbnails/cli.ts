/**
 * Renders the codex's card faces and the card back into small WebP images.
 *
 *   pnpm thumbnails
 *
 * It clears the manifest so the library draws its SVG art, builds the site,
 * opens the codex in Chrome and captures each standard card, alone on a stage. Set
 * THUMBNAIL_BROWSER_CHANNEL=chrome to use an installed Chrome instead of
 * Playwright's own browser. Commit the images and the manifest afterwards.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium, type Locator, type Page } from "@playwright/test";
import { pngToWebp } from "../images/webp.ts";
import { startExportServer } from "../site/exportServer.ts";
import { run } from "../site/process.ts";
import { site } from "../site/siteConfig.ts";
import {
  artworkSourceHash,
  BACK_FILE_NAME,
  BACK_SMALL_FILE_NAME,
  BACK_SMALL_SCALE,
  CAPTURE_CSS_WIDTH,
  CAPTURE_PIXEL_RATIO,
  emptyManifest,
  MANIFEST_PATH,
  THUMBNAIL_PUBLIC_DIR,
  thumbnailFileName,
  WEBP_QUALITY,
  type ThumbnailManifest,
} from "./catalogThumbnails.ts";

const CAPTURE_PORT = 4320;
/** The card's own 1px border stays in CSS, so the capture leaves it out. */
const BORDER_PX = 1;

function writeManifest(manifest: ThumbnailManifest) {
  writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
}

/** The codex's section tabs: every standard card is in one of them. */
const SECTION_TAB = ".codex__tab";
const CATALOG_CARD = ".codex__thumb[data-card-id]";
const STAGE_ID = "thumbnail-stage";

/**
 * Lays one element's markup alone on a stage at the capture width, above
 * the book, so neither the page's layout nor its clipping changes the image.
 */
async function stage(page: Page, markup: string): Promise<Locator> {
  await page.evaluate(
    ({ id, markup, width }) => {
      document.getElementById(id)?.remove();
      const holder = document.createElement("div");
      holder.id = id;
      holder.style.cssText = `position:fixed;left:0;top:0;width:${width}px;z-index:2147483647;`;
      holder.innerHTML = markup;
      document.body.append(holder);
    },
    { id: STAGE_ID, markup, width: CAPTURE_CSS_WIDTH },
  );
  return page.locator(`#${STAGE_ID} > *`);
}

async function shoot(
  page: Page,
  subject: Locator,
  inset: number,
): Promise<{
  readonly png: Buffer;
  readonly width: number;
  readonly height: number;
}> {
  const box = await subject.boundingBox();
  if (!box) throw new Error("The staged card has no size; check its markup.");
  const clip = {
    x: box.x + inset,
    y: box.y + inset,
    width: box.width - inset * 2,
    height: box.height - inset * 2,
  };
  const png = await page.screenshot({ clip, omitBackground: true });
  return { png, width: clip.width, height: clip.height };
}

/** The card back, alone, at the capture width and at half of it. */
async function captureBack(
  page: Page,
  outputDir: string,
): Promise<{ readonly back: string; readonly backSmall: string }> {
  await page.getByRole("button", { name: "牌背" }).click();
  const markup = await page
    .locator("[data-card-back-svg]")
    .first()
    .evaluate((svg) => svg.outerHTML);
  const subject = await stage(
    page,
    `<div style="aspect-ratio:2/3;width:100%">${markup.replace("<svg", '<svg width="100%" height="100%"')}</div>`,
  );
  const { png } = await shoot(page, subject, 0);
  writeFileSync(path.join(outputDir, BACK_FILE_NAME), await toWebp(page, png));
  writeFileSync(
    path.join(outputDir, BACK_SMALL_FILE_NAME),
    await toWebp(page, png, BACK_SMALL_SCALE),
  );
  return { back: BACK_FILE_NAME, backSmall: BACK_SMALL_FILE_NAME };
}

function toWebp(page: Page, png: Buffer, scale = 1): Promise<Buffer> {
  return pngToWebp(page, png, WEBP_QUALITY, scale);
}

/** Every face in the codex, section by section, each staged alone. */
async function capture(page: Page, outputDir: string) {
  const cards: Record<string, string> = {};
  let size = { width: 0, height: 0 };
  const tabs = page.locator(SECTION_TAB);
  for (let index = 0; index < (await tabs.count()); index += 1) {
    await tabs.nth(index).click();
    const faces = await page.locator(CATALOG_CARD).evaluateAll((elements) =>
      elements.map((element) => ({
        id: element.getAttribute("data-card-id") ?? "",
        markup: element.querySelector(".card-artwork")?.outerHTML ?? "",
      })),
    );
    for (const { id, markup } of faces) {
      if (!markup) throw new Error(`Card ${id} has no artwork in the codex.`);
      const subject = await stage(page, markup);
      const shot = await shoot(page, subject, BORDER_PX);
      const file = thumbnailFileName(id);
      writeFileSync(path.join(outputDir, file), await toWebp(page, shot.png));
      cards[id] = file;
      size = {
        width: Math.round(shot.width * CAPTURE_PIXEL_RATIO),
        height: Math.round(shot.height * CAPTURE_PIXEL_RATIO),
      };
    }
  }
  return { cards, size };
}

async function main() {
  const outputDir = path.join("public", THUMBNAIL_PUBLIC_DIR);
  writeManifest(emptyManifest());
  rmSync(outputDir, { recursive: true, force: true });
  mkdirSync(outputDir, { recursive: true });
  run("pnpm", ["build"]);

  const server = await startExportServer(site.exportDir, CAPTURE_PORT);
  const browser = await chromium.launch({
    channel: process.env.THUMBNAIL_BROWSER_CHANNEL,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1600, height: 1000 },
      deviceScaleFactor: CAPTURE_PIXEL_RATIO,
      reducedMotion: "reduce",
    });
    await page.goto(`http://127.0.0.1:${CAPTURE_PORT}/#codex`);
    await page.evaluate(() => document.fonts.ready);
    await page.locator(CATALOG_CARD).first().waitFor();
    const { cards, size } = await capture(page, outputDir);
    const backs = await captureBack(page, outputDir);
    writeManifest({
      ...emptyManifest(),
      sourceHash: artworkSourceHash((file) => readFileSync(file, "utf8")),
      ...size,
      cards,
      ...backs,
    });
    console.log(
      `Captured ${Object.keys(cards).length} thumbnails into ${outputDir}.`,
    );
  } finally {
    await browser.close();
    server.close();
  }
}

await main();
