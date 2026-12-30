#!/usr/bin/env node
// サムネイルの HTML を PNG に書き出す。1200×630px、名前が -square.html なら 1080×1080px。
// 使い方: node scripts/render-thumbnail.mjs thumbnails/<名前>.html
// 要 Playwright（Chromium）と、端末に入った Noto Sans JP などの日本語フォント。
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const input = process.argv[2];
if (!input?.endsWith('.html')) {
  console.error('使い方: node scripts/render-thumbnail.mjs thumbnails/<名前>.html');
  process.exit(1);
}
const viewport = input.endsWith('-square.html') ? { width: 360, height: 360 } : { width: 400, height: 210 };
const browser = await chromium.launch();
const page = await browser.newPage({ viewport, deviceScaleFactor: 3 });
await page.goto(pathToFileURL(resolve(input)).href);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: input.replace(/\.html$/, '.png') });
await browser.close();
