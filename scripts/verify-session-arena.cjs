// Run against a Vite dev server. PLAYWRIGHT_MODULE can point at an existing installation.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 850 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') console.error(message.text()); });
    fs.writeFileSync('scripts/.session-arena-harness.tsx', `
      import React from 'react';
      import ReactDOM from 'react-dom/client';
      import SessionsPanel from '/src/components/SessionsPanel.tsx';
      import '/src/base.css'; import '/src/App.css';
      const now = Date.now()/1000;
      const sessions = Array.from({length: 9}, (_, i) => ({id: String(i), tool: i%2 ? 'claude' : 'codex', project: 'Project '+i, model: i%2 ? 'Claude model' : 'Codex model', branch: 'feature/squad', lastActive: now-i*45, subagent: i===3, contextTokens: 12345, totalTokens: 67890}));
      function Harness() {
        const [music, setMusic] = React.useState({ connected: true, playing: true, title: 'Test soundtrack', artist: 'Test artist' });
        window.setTestMusic = setMusic;
        return React.createElement('div', {className: 'app', style:{height:'auto',padding:20}}, React.createElement(SessionsPanel, {sessions, loading:false, nowPlaying:music}));
      }
      ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(Harness));
    `);
    await page.route('**/src/main.tsx', route => route.fulfill({ contentType: 'text/javascript', body: "import '/scripts/.session-arena-harness.tsx';" }));
    await page.goto(process.env.ARENA_URL || 'http://127.0.0.1:4196');
    await page.locator('.session-arena').waitFor({ timeout: 10000 }).catch(async error => {
      console.error('Browser errors:', errors, 'Body:', await page.locator('body').innerText());
      throw error;
    });
    await page.locator('.tour-card').waitFor();
    assert.match(await page.locator('.tour-card').innerText(), /Your coding party/);
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    assert.match(await page.locator('.tour-card').innerText(), /A soundtrack/);
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await page.locator('.tour-card').press('ArrowRight');
    await page.locator('.tour-card').press('ArrowRight');
    assert.match(await page.locator('.tour-card').innerText(), /Inspect a member/);
    await page.locator('.tour-card').press('Escape');
    assert.equal(await page.locator('.tour-card').count(), 0);
    assert.equal(await page.locator('.arena-unit').count(), 6);
    assert.equal(await page.locator('.session').count(), 9);
    await page.locator('.arena-unit').nth(1).click();
    assert.match(await page.locator('.arena-inspect').innerText(), /Project 1/);
    assert.equal(await page.locator('.arena-avatar').first().evaluate(e => getComputedStyle(e).animationName), 'arena-dance');
    await page.getByRole('button', { name: 'Music motion on' }).click();
    assert.equal(await page.locator('.session-arena.dancing').count(), 0);
    await page.getByRole('button', { name: 'Music motion off' }).click();
    await page.evaluate(() => window.setTestMusic({ connected:true, playing:false, title:'Test soundtrack', artist:'Test artist' }));
    await page.waitForFunction(() => !document.querySelector('.session-arena.dancing'));
    assert.match(await page.locator('.arena-soundtrack').innerText(), /paused/);
    await page.emulateMedia({ reducedMotion:'reduce' });
    assert.equal(await page.locator('.arena-avatar').first().evaluate(e => getComputedStyle(e).animationName), 'none');
    await page.emulateMedia({ reducedMotion:'no-preference' });
    await page.evaluate(() => document.querySelector('.app').classList.add('idle'));
    assert.equal(await page.locator('.arena-avatar').first().evaluate(e => getComputedStyle(e).animationPlayState), 'paused');
    await page.evaluate(() => document.querySelector('.app').classList.remove('idle'));
    await page.getByRole('button', { name:'Replay coding squad tour' }).click();
    await page.locator('.tour-card').waitFor();
    await page.locator('.tour-card').press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Replay coding squad tour');
    await page.reload();
    await page.locator('.session-arena').waitFor();
    await page.waitForTimeout(1100);
    assert.equal(await page.locator('.tour-card').count(), 0);
    fs.mkdirSync('artifacts/session-arena', { recursive:true });
    await page.screenshot({path:'artifacts/session-arena/desktop.png', fullPage:true});
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await page.getByRole('button', {name:'Replay coding squad tour'}).click();
    await page.locator('.tour-card').waitFor();
    const rect = await page.locator('.tour-card').boundingBox();
    assert.ok(rect.x >= 0 && rect.x + rect.width <= 390);
    await page.screenshot({path:'artifacts/session-arena/mobile-tour.png', fullPage:true});
    assert.deepEqual(errors, []);
    console.log('PASS: squad cap, selection, music toggle/pause, reduced motion, idle pause, tour keyboard/back/replay/persistence/focus, mobile layout; screenshots in artifacts/session-arena');
  } finally {
    await browser.close();
    fs.rmSync('scripts/.session-arena-harness.tsx', {force:true});
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
