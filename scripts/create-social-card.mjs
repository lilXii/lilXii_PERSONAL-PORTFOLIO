import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const icon = await readFile('public/lilxii-icon.svg', 'utf8');
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#0a0c10;color:#e9ecea;font-family:Arial,sans-serif;position:relative;overflow:hidden;padding:60px 68px}
  body:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 88% 80%,#53d9ed1f,transparent 55%),linear-gradient(115deg,transparent 65%,#b7f87a0b 65%)}
  header{display:flex;align-items:center;gap:18px;font-size:36px;font-weight:800;position:relative}header svg{width:58px;height:58px}
  .rule{height:1px;background:#354048;margin-top:28px;position:relative}.kicker{margin-top:40px;font:14px Consolas,monospace;letter-spacing:3px;color:#99a2a7;position:relative}
  h1{font-size:96px;line-height:1.1;letter-spacing:-4px;font-weight:500;margin:20px 0 25px;position:relative}h1 span{color:#b7f87a}
  .focus{font-size:23px;color:#b6c0c5;position:relative;letter-spacing:.2px}footer{position:absolute;left:68px;right:68px;bottom:48px;border-top:1px solid #354048;padding-top:22px;display:flex;justify-content:space-between;font:13px Consolas,monospace;color:#9ca9b0;letter-spacing:1.5px}footer b{color:#b7f87a;font-weight:400}
  .accent{position:absolute;right:68px;top:230px;width:190px;height:155px;border:1px solid #53d9ed66;transform:skewY(-12deg)}.accent:before{content:"";position:absolute;inset:22px;border:1px solid #ff4da677}.accent:after{content:"↗";font:90px Arial;position:absolute;top:20px;left:45px;color:#b7f87a}
  </style></head><body><header>${icon}<span>lilXii</span></header><div class="rule"></div><div class="kicker">PERSONAL PORTFOLIO / SELECTED WORK</div><h1>ChenShi Liu<br><span>AI · XR · UX</span></h1><div class="focus">Research. Development. Experience.</div><div class="accent"></div><footer><span>INTERACTIVE SYSTEMS · RACING · VIDEO</span><b>EXPLORE THE GARAGE ↗</b></footer></body></html>`);
  await page.screenshot({ path: 'public/social-card.png', animations: 'disabled' });
  console.log('Created public/social-card.png (1200 × 630).');
} finally { await browser.close(); }
