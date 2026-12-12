#!/usr/bin/env node
/**
 * Automated playtest: plays every Mars fate through the real game in headless Chromium,
 * checks the right card or toast appears, and saves screenshots to artifacts/playtest/.
 *
 *   npm run dev            (in another terminal)
 *   npm run playtest
 *
 * Env: GAME_URL (default http://localhost:5173/), CHROME (path to a Chrome/Chromium executable).
 */
import { chromium } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT = path.join(ROOT, 'artifacts', 'playtest');
const GAME_URL = process.env.GAME_URL ?? 'http://localhost:5173/';
const CANDIDATES = [
  process.env.CHROME,
  path.join(os.homedir(), 'AppData/Local/ms-playwright/chromium-1255/chrome-win64/chrome.exe'),
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium', '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const executablePath = CANDIDATES.find((p) => existsSync(p));
if (!executablePath) throw new Error('No Chrome/Chromium found. Set CHROME=/path/to/chrome');

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath, headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });

const results = [];
const shots = [];
const step = (s) => page.evaluate((x) => window.game.debugStep(x), s);
const shot = async (name) => { const p = path.join(OUT, `${name}.png`); await page.screenshot({ path: p }); shots.push(p); };
const cardTitle = () => page.evaluate(() => document.querySelector('#card-title')?.textContent ?? null);
const toasts = () => page.evaluate(() => [...document.querySelectorAll('.toast b')].map((b) => b.textContent));
const check = (scenario, expected, got) => {
  const pass = Array.isArray(got) ? got.includes(expected) : got === expected;
  results.push({ scenario, expected, got, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${scenario}: expected "${expected}", got ${JSON.stringify(got)}`);
};

await page.goto(GAME_URL);
await page.waitForFunction(() => window.game && document.querySelector('.title-card'));
await page.evaluate(() => {
  localStorage.clear();
  window.key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
  window.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  window.waitFor = async (fn, ms = 20000) => { const t0 = performance.now(); while (!fn()) { if (performance.now() - t0 > ms) throw new Error('waitFor timed out'); await window.sleep(50); } };
  window.game.manual = true;
});
await page.waitForTimeout(800);
await shot('00-title');

// Title → ship → briefing → launch, using real clicks.
await page.click('.title-card .btn.primary');
await page.waitForTimeout(500);
await step(0.5);
await shot('01-ship');
await page.click('.world-tag[aria-label="Visit Mars"]');
await page.waitForSelector('.card.briefing');
await shot('02-briefing');

/** Start a run on `world` and wait until `stage` is live. */
async function begin(method, stage = 'entry', world = 'mars') {
  await page.evaluate(async ([m, s, w]) => {
    const g = window.game;
    g.ui.close();
    g.run = null;
    g.startRun(w, m);
    if (s !== 'orbit') g.goto(s);
    await window.waitFor(() => g.stageId === s && !g.transitioning);
  }, [method, stage, world]);
}
const press = (code) => page.evaluate((c) => { window.key(c, true); window.game.debugStep(1 / 60); window.key(c, false); }, code);
const closeCard = () => page.evaluate(() => window.game.ui.close());

// ---------- Entry ----------
await page.click('.card.briefing .btn.primary'); // Launch with the capsule selected
await page.evaluate(() => window.waitFor(() => window.game.stageId === 'orbit' && !window.game.transitioning));
await step(1);
await shot('02b-orbit-mars');
await press('KeyE');
await page.evaluate(() => window.waitFor(() => window.game.stageId === 'entry' && !window.game.transitioning));
check('Launch starts a spacewalk; E at the hatch boards the lander', 'entry', await page.evaluate(() => window.game.stageId));
await step(3.4);
await page.evaluate(() => window.key('KeyS', true));
await step(6);
await shot('03-entry-too-steep');
await step(20);
await page.evaluate(() => window.key('KeyS', false));
await shot('04-burnup-card');
check('Entry, holding S (too steep)', 'Shooting star', await cardTitle());

await begin('capsule');
await step(3.4);
await page.evaluate(() => window.key('KeyW', true));
await step(6);
await shot('05-entry-skipping');
await step(10);
await page.evaluate(() => window.key('KeyW', false));
check('Entry, holding W (too shallow)', 'Skipping stone', await cardTitle());

await begin('suit');
await step(3.4 + 1.5);
await shot('06-suit-only');
await step(6);
check('Entry in just a spacesuit', 'No heat shield', await cardTitle());

// ---------- Full successful chain: steer the entry, autopilot the landing ----------
await begin('capsule');
await step(3.4);
const entry = await page.evaluate(() => {
  const g = window.game;
  let snap = false;
  for (let i = 0; i < 60 * 30 && g.stage.phase === 'flying'; i++) {
    const a = g.stage.state.angle;
    window.key('KeyW', a < -15);
    window.key('KeyS', a > -14);
    g.debugStep(1 / 60);
    if (!snap && g.stage.state.t > 9) { snap = true; break; }
  }
  return g.stage.state;
});
await shot('07-entry-steering');
const entryEnd = await page.evaluate(() => {
  const g = window.game;
  for (let i = 0; i < 60 * 30 && g.stage.phase === 'flying'; i++) {
    const a = g.stage.state.angle;
    window.key('KeyW', a < -15);
    window.key('KeyS', a > -14);
    g.debugStep(1 / 60);
  }
  window.key('KeyW', false); window.key('KeyS', false);
  return { phase: g.stage.phase, heat: g.stage.state.heat };
});
check('Entry, steering inside the corridor', 'survived', entryEnd.phase);
await step(2);
await page.evaluate(() => window.waitFor(() => window.game.stageId === 'descent' && !window.game.transitioning));
await page.evaluate(() => { window.key('KeyP', true); window.game.debugStep(0.1); window.key('KeyP', false); });
await step(8);
await shot('08-descent-parachute');
const landing = await page.evaluate(() => {
  const g = window.game;
  const brake = 3 * 3.71 - 3.71;
  let shotAt = null;
  for (let i = 0; i < 60 * 300 && !g.stage.state.landed; i++) {
    const s = g.stage.state;
    window.key('Space', s.v > 1.5 && (s.v * s.v) / (2 * brake) >= s.alt - 20);
    g.debugStep(1 / 60);
    if (s.alt < 30 && !shotAt) { shotAt = { ...s }; break; }
  }
  return shotAt;
});
await shot('09-descent-rockets');
const landed = await page.evaluate(() => {
  const g = window.game;
  const brake = 3 * 3.71 - 3.71;
  for (let i = 0; i < 60 * 120 && !g.stage.state.landed; i++) {
    const s = g.stage.state;
    window.key('Space', s.v > 1.5 && (s.v * s.v) / (2 * brake) >= s.alt - 20);
    g.debugStep(1 / 60);
  }
  window.key('Space', false);
  return g.stage.state;
});
await step(1);
await shot('10-touchdown');
check(`Rocket landing (touchdown at ${landed.v.toFixed(1)} m/s)`, 'Touchdown', await toasts());
await step(3);
await page.evaluate(() => window.waitFor(() => window.game.stageId === 'surface' && !window.game.transitioning));

// ---------- Surface ----------
await step(1);
await shot('11-surface');
// Walk forward for 2 s with real keys.
const walked = await page.evaluate(() => { const g = window.game; const z0 = g.stage.pos.z; window.key('KeyW', true); g.debugStep(2); window.key('KeyW', false); return z0 - g.stage.pos.z; });
check('Walking with W moves the astronaut', true, walked > 2.5);
const jump = await page.evaluate(() => { const g = window.game; window.key('Space', true); g.debugStep(1 / 60); window.key('Space', false); let top = 0; const y0 = g.stage.pos.y; for (let i = 0; i < 60; i++) { g.debugStep(1 / 60); top = Math.max(top, g.stage.pos.y - y0); } return top; });
check(`Jump height on Mars (${jump.toFixed(2)} m)`, true, jump > 0.7 && jump < 1.1);

await page.evaluate(() => { const s = window.game.stage; s.pos.set(13, 0, -5.5); s.camYaw = 0.6; });
await step(0.2);
await page.evaluate(() => { window.key('KeyE', true); window.game.debugStep(1 / 60); window.key('KeyE', false); });
await step(0.5);
await shot('12-garden');
check('Planting in the greenhouse', 'Toxic garden', await toasts());

await page.evaluate(() => { const s = window.game.stage; s.pos.set(0.4, 0, 3.2); s.camYaw = 0.3; });
await step(0.2);
await page.evaluate(() => { window.key('KeyE', true); window.game.debugStep(1 / 60); window.key('KeyE', false); });
await step(0.3);
check('Reading the dosimeter', 'The slow dose', await toasts());

// Wait for sunset (hold T), looking toward the Sun.
await page.evaluate(() => { const s = window.game.stage; s.pos.set(3, 0, 10); s.camYaw = -0.25; s.camPitch = 0.12; window.key('KeyT', true); });
await page.evaluate(() => { const g = window.game; for (let i = 0; i < 60 * 30 && !g.stage.sunsetSeen; i++) g.debugStep(1 / 60); });
await step(0.6);
await shot('13-blue-sunset');
check('Waiting until sunset', 'Blue sunset', await toasts());
await page.evaluate(() => { const g = window.game; for (let i = 0; i < 60 * 30 && g.stage.hour > 6 && g.stage.hour < 23.5; i++) g.debugStep(1 / 60); });
await shot('14-night');
await page.evaluate(() => { const g = window.game; for (let i = 0; i < 60 * 40 && !g.stage.seq; i++) g.debugStep(1 / 60); window.key('KeyT', false); });
await step(5);
await shot('15-dust-storm');
await step(9);
await shot('16-dust-storm-card');
check('Waiting through the night on solar power', 'Lights out', await cardTitle());

await begin('capsule', 'surface');
await step(0.5);
await page.evaluate(() => { window.key('KeyH', true); window.game.debugStep(1 / 60); window.key('KeyH', false); });
await step(5);
await shot('17-helmet-off');
await step(8);
await shot('18-helmet-card');
check('Taking the helmet off', 'Boiling at body temperature', await cardTitle());

await begin('capsule', 'descent');
await page.evaluate(() => { window.key('KeyP', true); window.game.debugStep(0.1); window.key('KeyP', false); });
await step(90);
check('Parachute only, no rockets', 'Seven minutes of terror', await cardTitle());

await begin('capsule', 'descent');
await page.evaluate(() => { window.key('KeyP', true); window.game.debugStep(0.1); window.key('KeyP', false); });
await step(5);
await page.evaluate(() => { window.key('Space', true); window.game.debugStep(40); window.key('Space', false); });
await step(90);
check('Rockets burned out high up', 'Cut off too soon', await cardTitle());

await begin('capsule', 'surface');
await page.evaluate(() => { const s = window.game.stage; s.pos.set(0, 0, 3.6); });
await step(0.2);
await page.evaluate(() => { window.key('KeyR', true); window.game.debugStep(1 / 60); window.key('KeyR', false); });
await step(0.3);
await shot('19-back-in-orbit');
check('Climbing back in at the lander', 'Back in orbit', await cardTitle());

// ---------- Spacewalk ----------
await begin('capsule', 'orbit', 'moon');
await step(1);
await shot('21-spacewalk-moon');
// Tethered: tear the suit at the antenna, then let the crewmate haul you in.
await page.evaluate(() => { const s = window.game.stage; s.pos.copy(s.ship.antenna); s.vel.set(0, 0, 0); });
await press('KeyE');
await step(5);
await shot('22-suit-tear');
await step(12);
check('Suit tear while tethered: crewmate hauls you in', 'Saved at 90 seconds', await toasts());
await step(5);
await page.evaluate(() => window.waitFor(() => window.game.stageId === 'descent' && !window.game.transitioning));
check('After being saved you carry on to the Moon descent', 'descent', await page.evaluate(() => window.game.stageId));

// Untethered tear, too far from the hatch.
await begin('capsule', 'orbit', 'moon');
await press('KeyT');
await page.evaluate(() => { const s = window.game.stage; s.pos.copy(s.ship.antenna); s.vel.set(0, 0, 0); });
await press('KeyE');
await step(14);
check('Suit tear without a tether', 'The 15-second clock', await cardTitle());

// Untethered tear, but you make it back to the hatch in time.
await begin('capsule', 'orbit', 'moon');
await press('KeyT');
await page.evaluate(() => { const s = window.game.stage; s.pos.copy(s.ship.antenna); s.vel.set(0, 0, 0); });
await press('KeyE');
await step(3);
await page.evaluate(() => { const s = window.game.stage; s.pos.copy(s.ship.hatch).add({ x: 0.5, y: 0.8, z: 0 }); s.vel.set(0, 0, 0); });
await press('KeyE');
await step(0.5);
check('Suit tear, back to the hatch in time', 'Saved at 90 seconds', await toasts());

// Untethered, burn all the jetpack fuel flying away.
await begin('capsule', 'orbit', 'moon');
await press('KeyT');
await page.evaluate(() => { window.key('KeyW', true); window.game.debugStep(17); window.key('KeyW', false); });
await step(8);
await shot('23-drift');
await step(12);
check('Untethered with an empty jetpack', 'Endless drift', await cardTitle());

// Tethered: flying away is stopped by the tether.
await begin('capsule', 'orbit', 'moon');
const tethered = await page.evaluate(() => { const g = window.game; window.key('KeyW', true); g.debugStep(17); window.key('KeyW', false); g.debugStep(20); return { d: g.stage.pos.distanceTo(g.stage.ship.hatch), seq: g.stage.seq }; });
check(`The tether holds you (${tethered.d.toFixed(1)} m from the hatch)`, true, tethered.d <= 25.01 && tethered.seq === null);

// ---------- Moon descent ----------
const moonAutopilot = () => page.evaluate(() => {
  const g = window.game;
  const brake = 3 * 1.62 - 1.62;
  for (let i = 0; i < 60 * 300 && !g.stage.state.landed; i++) {
    const s = g.stage.state;
    window.key('Space', s.v > 1.5 && (s.v * s.v) / (2 * brake) >= s.alt - 20);
    g.debugStep(1 / 60);
  }
  window.key('Space', false);
  return g.stage.state;
});
await begin('capsule', 'descent', 'moon');
await step(1);
await shot('24-moon-descent');
await press('KeyP');
await step(2);
await shot('25-moon-limp-parachute');
await step(150);
check('Parachute on the Moon', 'Parachute to nowhere', await cardTitle());

await begin('capsule', 'descent', 'moon');
await step(150);
check('No rockets on the Moon', 'Hard landing', await cardTitle());

await begin('capsule', 'descent', 'moon');
const moonLanded = await moonAutopilot();
await step(0.5);
await shot('26-moon-touchdown');
check(`Rocket landing on the Moon (${moonLanded.v.toFixed(1)} m/s)`, 'One small step', await toasts());
await step(4);
await page.evaluate(() => window.waitFor(() => window.game.stageId === 'surface' && !window.game.transitioning));

// ---------- Moon surface ----------
await step(1);
await shot('27-moon-surface');
const memEarly = await page.evaluate(() => ({ ...window.game.renderer.info.memory }));
const moonJump = await page.evaluate(() => { const g = window.game; window.key('Space', true); g.debugStep(1 / 60); window.key('Space', false); let top = 0; const y0 = g.stage.pos.y; for (let i = 0; i < 240; i++) { g.debugStep(1 / 60); top = Math.max(top, g.stage.pos.y - y0); } return top; });
check(`Jump height on the Moon (${moonJump.toFixed(2)} m, Mars was ${jump.toFixed(2)} m)`, true, moonJump > jump * 2);
check('First jump on the Moon', 'Six times higher', await toasts());
await page.evaluate(() => { const g = window.game; g.stage.camYaw = Math.PI; window.key('KeyW', true); g.debugStep(31); window.key('KeyW', false); });
await step(0.3);
check(`Long walk on the Moon (${(await page.evaluate(() => window.game.stage.distanceWalked)).toFixed(0)} m)`, 'Sharp and sticky', await toasts());
await page.evaluate(() => { const s = window.game.stage; s.pos.set(58, 0, -72); s.pos.y = 0; s.camYaw = 0.8; });
await step(0.1);
await page.evaluate(() => { const s = window.game.stage; s.walker.place(58, -72); });
await step(14);
await shot('28-shadow-crater');
await step(20);
check('Walking into the permanently shadowed crater', 'The coldest place', await cardTitle());

await begin('capsule', 'surface', 'moon');
await step(0.5);
await press('KeyH');
await step(13);
check('Taking the helmet off on the Moon', 'Instant vacuum', await cardTitle());

await begin('capsule', 'surface', 'moon');
await step(1);
await shot('29-moon-surface-start');
const mem = await page.evaluate(() => ({ ...window.game.renderer.info.memory }));
await page.evaluate(() => { window.game.stage.walker.place(0, 3.6); });
await step(0.2);
await press('KeyR');
await step(0.3);
check('Back to orbit from the Moon', 'Back in orbit', await cardTitle());

// ---------- Fate collection ----------
await page.evaluate(() => { window.game.ui.close(); });
await page.click('[data-fates]');
await page.waitForSelector('.card.collection');
await shot('30-collection');
const tiles = await page.evaluate(() => ({ all: document.querySelectorAll('.tile').length, found: document.querySelectorAll('button.tile').length }));
check(`Collection shows every fate (${tiles.found} found tiles)`, 21, tiles.all);
await page.click('button.tile');
check('A found tile opens its fate card', true, await page.evaluate(() => !!document.querySelector('.card.fate')));
await page.evaluate(() => window.game.ui.close());

// GPU memory: two Moon-surface visits several runs apart must use the same memory (old stages freed).
check(`GPU memory freed between runs (geometries ${memEarly.geometries}→${mem.geometries}, textures ${memEarly.textures}→${mem.textures})`, true,
  mem.geometries <= memEarly.geometries + 5 && mem.textures <= memEarly.textures + 2);

// Persistence: reload and check the save survived.
const before = await page.evaluate(() => ({ found: window.game.save.found.size, clone: window.game.save.clone }));
await page.reload();
await page.waitForFunction(() => window.game);
const after = await page.evaluate(() => ({ found: window.game.save.found.size, clone: window.game.save.clone }));
check(`Save survives a reload (${before.found} fates, clone #${before.clone})`, true, before.found === after.found && before.clone === after.clone);
check('All 21 fates found in one session', 21, after.found);

// Resize: UI stays inside the window at common sizes.
for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(300);
  const fits = await page.evaluate(() => [...document.querySelectorAll('.topbar, .card')].every((e) => { const r = e.getBoundingClientRect(); return r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.left >= -1; }));
  check(`UI fits at ${w}×${h}`, true, fits);
}
await shot('20-title-1920');

const failed = results.filter((r) => !r.pass);
const realErrors = errors.filter((e) => !/GPU stall|ReadPixels|Automatic fallback to software WebGL|swiftshader/i.test(e));
await writeFile(path.join(OUT, 'report.json'), JSON.stringify({ when: new Date().toISOString(), results, errors: realErrors, shots }, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} checks passed. Console errors/warnings: ${realErrors.length}`);
for (const e of realErrors.slice(0, 10)) console.log(`  ${e}`);
await browser.close();
process.exit(failed.length || realErrors.length ? 1 : 0);
