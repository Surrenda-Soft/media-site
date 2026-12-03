import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

function toDataUri(relPath, mime) {
  const abs = path.resolve(process.cwd(), relPath);
  const b64 = fs.readFileSync(abs).toString('base64');
  return `data:${mime};base64,${b64}`;
}

const WHITE_LOGO = toDataUri('public/assets/logos/GoodDeedLogo-Transparent-White.png', 'image/png');
const VERTICAL_LOGO = toDataUri('public/assets/logos/GoodDeedLogo-Transparent-Vertical.png', 'image/png');
const BONDI_BG = toDataUri('public/images/bondi-hero.jpg', 'image/jpeg');

const DESIGNS = [
  {
    id: 'teal',
    logo: WHITE_LOGO,
    bg: 'radial-gradient(70% 60% at 50% 30%, #0E5A66 0%, #073E48 70%)',
    ink: '#FFFFFF',
    sub: '#FFD25E',
  },
  {
    id: 'cream',
    logo: VERTICAL_LOGO,
    bg: 'radial-gradient(70% 60% at 50% 30%, #FFFFFF 0%, #FFF1CC 80%)',
    ink: '#073E48',
    sub: '#9A5B00',
  },
  {
    id: 'bondi',
    logo: WHITE_LOGO,
    bg: `linear-gradient(180deg, rgba(7,62,72,0.42), rgba(7,62,72,0.84)), url('${BONDI_BG}') center / cover no-repeat`,
    ink: '#FFFFFF',
    sub: '#FFD25E',
  },
];

const outDir = path.resolve(process.cwd(), 'public/images/social');
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const d of DESIGNS) {
    const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        width: 1200px;
        height: 630px;
        background: ${d.bg};
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 48px;
        padding: 58px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      }
      .logo {
        width: 42%;
        height: auto;
        display: block;
      }
      .textCol {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 22px;
      }
      h1 {
        max-width: 11ch;
        font-size: 58px;
        font-weight: 800;
        line-height: 1.08;
        color: ${d.ink};
      }
      .bar {
        width: 154px;
        height: 10px;
        border-radius: 999px;
        background: #F5AE13;
      }
      .tag {
        font-size: 26px;
        font-weight: 700;
        color: ${d.sub};
      }
    </style>
  </head>
  <body>
    <img class="logo" src="${d.logo}" alt="Good Deed Day" />
    <div class="textCol">
      <h1>I did a good deed today</h1>
      <span class="bar"></span>
      <p class="tag">#GoodDeedDay &middot; gooddeed.day</p>
    </div>
  </body>
</html>`;
    await page.setContent(html, { waitUntil: 'load' });
    const outPath = path.join(outDir, `share-${d.id}.png`);
    await page.screenshot({ path: outPath, type: 'png' });
    console.log(`Generated ${outPath}`);
  }
} finally {
  await browser.close();
}
