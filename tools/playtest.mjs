// Automated playthrough of one house: start `npm start`, then `npm run playtest -- <1-4>`.
// Needs the Playwright browser once: `npx playwright install chromium`.
import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(process.env.GAME_URL || 'http://localhost:8080/'); await p.waitForTimeout(3000);
const lv = +(process.argv[2] || 1); const t0 = Date.now();
await p.evaluate(lv => window.__luv.startLevel(lv), lv);
const vis = async s => p.locator(s).first().isVisible().catch(() => false);
const click = async s => p.locator(s).first().click({ force: true, timeout: 3000 }).catch(() => {});
let ok = false;
for (let step = 0; step < 260; step++) {
  await p.waitForTimeout(600);
  if (await vis('.un-card')) { if (await vis('.un-skip')) await click('.un-skip'); await p.waitForTimeout(800);
    const opts = p.locator('.un-quiz .opt'); const n = await opts.count(); for (let i = 0; i < n; i++) { if (await vis('.un-next')) break; await opts.nth(i).click({ force: true, timeout: 3000 }).catch(() => {}); await p.waitForTimeout(400); }
    ok = await vis('.un-next'); if (ok) { await click('.un-next'); await p.waitForTimeout(3000); ok = await vis('#s-map'); } break; }
  if (await vis('#card .opt:not([disabled])')) { const n = await p.locator('#card .opt:not([disabled])').count(); await p.locator('#card .opt:not([disabled])').nth(step % n).click({ force: true, timeout: 3000 }).catch(() => {}); continue; }
  if (await vis('#card button.ok')) { await click('#card button.ok'); continue; }
  if (await vis('#say')) { await click('#say'); continue; }
  const goal = (await vis('#goal')) ? await p.locator('#goal span').textContent() : '';
  if (/Tap the switch|Turn it OFF/.test(goal)) { await click('.hd.tog'); continue; }
  if (/turn it around/.test(goal) && await vis('.hd.flip')) { await p.locator('.hd.flip').last().click({ force: true, timeout: 3000 }).catch(() => {}); continue; }
  if (/Take out the wire/.test(goal) && await vis('.hd.rm') && !(await vis('.hd.flip'))) { await click('.hd.rm'); continue; }
  if (/Mend the line/.test(goal)) { await click('.tray .part.yes'); continue; }
  if (await vis('.tray .part:not(.yes):not(.no)')) { await p.locator('.tray .part:not(.yes):not(.no)').last().click({ force: true, timeout: 3000 }).catch(() => {}); await p.waitForTimeout(400); if (await vis('.hd.slot.ready')) await click('.hd.slot.ready'); continue; }
}
console.log(`house ${lv}: ${ok ? 'COMPLETED → map' : 'STUCK'} in ${Math.round((Date.now() - t0) / 1000)}s; errors: ${JSON.stringify(errs.filter(e => !/GL Driver|GPU stall/.test(e)))}`);
await b.close();
