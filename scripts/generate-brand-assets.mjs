import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicDirectory = join(repositoryRoot, 'web', 'public');
const sourcePath = join(publicDirectory, 'Dental_core_Logo.svg');

const source = await readFile(sourcePath, 'utf8');
const logoGroup = source.match(
  /<g id="g6" transform="([^"]+)">([\s\S]*?)<\/g>/,
);

if (!logoGroup) {
  throw new Error(`No se encontró el grupo principal del logo en ${sourcePath}`);
}

const [, transform, rawPaths] = logoGroup;
const paths = rawPaths
  .trim()
  .replace(/\s+id="[^"]+"/g, '')
  .replace(/style="fill:([^"]+)"/g, 'fill="$1"');

const favicon = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="150 36 416 416">
  <title>DentalCore</title>
  <g transform="${transform}">
    ${paths}
  </g>
</svg>
`;

await writeFile(join(publicDirectory, 'favicon.svg'), favicon);
await writeFile(join(publicDirectory, 'dentalcore-logo.svg'), favicon);

const logoDataUrl = `data:image/svg+xml;base64,${Buffer.from(favicon).toString('base64')}`;
const browser = await chromium.launch({ headless: true });

async function renderAsset({ fileName, width, height, markup }) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });

  await page.setContent(`<!doctype html>
    <html>
      <head>
        <style>
          * { box-sizing: border-box; }
          html, body { margin: 0; width: ${width}px; height: ${height}px; }
        </style>
      </head>
      <body>${markup}</body>
    </html>`);

  await page.locator('#canvas').screenshot({
    path: join(publicDirectory, fileName),
    omitBackground: true,
  });
  await page.close();
}

try {
  await renderAsset({
    fileName: 'favicon-32x32.png',
    width: 32,
    height: 32,
    markup: `<div id="canvas" style="display:grid;place-items:center;width:32px;height:32px"><img alt="" src="${logoDataUrl}" style="width:32px;height:32px"></div>`,
  });

  await renderAsset({
    fileName: 'apple-touch-icon.png',
    width: 180,
    height: 180,
    markup: `<div id="canvas" style="display:grid;place-items:center;width:180px;height:180px;background:#f7fbfb"><img alt="" src="${logoDataUrl}" style="width:156px;height:156px"></div>`,
  });

  await renderAsset({
    fileName: 'og-image.png',
    width: 1200,
    height: 630,
    markup: `<div id="canvas" style="display:flex;align-items:center;width:1200px;height:630px;padding:72px 96px;background:linear-gradient(135deg,#f7fbfb 0%,#e8f4f4 100%);font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;color:#386178"><div style="display:grid;place-items:center;width:380px;height:486px;border-radius:52px;background:rgba(255,255,255,.72);box-shadow:0 24px 70px rgba(56,97,120,.12)"><img alt="" src="${logoDataUrl}" style="width:342px;height:342px"></div><div style="padding-left:72px"><div style="font-size:92px;font-weight:750;letter-spacing:-4px;line-height:1">DentalCore</div><div style="margin-top:28px;font-size:38px;font-weight:500;color:#5f7f8f">Gestión clínica dental</div></div></div>`,
  });
} finally {
  await browser.close();
}

console.log('Assets de marca generados en web/public');
