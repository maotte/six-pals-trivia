// Draws the app icons from the Amigos Games logo. Needs Playwright: node tools/icons.mjs
import { chromium } from 'playwright';
import { LOGO } from '../home/logo.js';
const b = await chromium.launch();
for (const s of [180, 192, 512]) {
  const p = await b.newPage({ viewport: { width: s, height: s } });
  await p.setContent(`<body style="margin:0;height:100vh;display:grid;place-items:center;background:#4a2a7f"><div style="width:66vw;height:66vw">${LOGO}</div>`);
  await p.screenshot({ path: new URL(`../icons/icon-${s}.png`, import.meta.url).pathname });
}
await b.close();
