// Helpers that drive WebFig like a student would: click menus, fill forms,
// press OK. Each `shot` marks the elements the student must use, then saves
// the same view in light and dark (WebFig follows prefers-color-scheme when it can).
import { chromium } from 'playwright';
import fs from 'node:fs';

export const OUT = process.env.OUT || '/work/out';
fs.mkdirSync(OUT, { recursive: true });

export const ROUTER = { R1: 'http://localhost:8081', R2: 'http://localhost:8082', R3: 'http://localhost:8083', R4: 'http://localhost:8084', R5: 'http://localhost:8085',
  // Stand-ins for the physical routers of Lab 15 (second container, ports 8091-8092 on the PC).
  HW1: 'http://host.docker.internal:8091', HW2: 'http://host.docker.internal:8092' };
const W = 1100, H = 700, TALL = 1500;

export async function openBrowser() {
  return chromium.launch();
}

export async function login(browser, r) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(60000);
  await page.goto(ROUTER[r] + '/');
  await page.getByRole('button', { name: 'Login' }).waitFor();
  return { ctx, page };
}

// Login form -> password prompt -> Cancel -> Advanced.
export async function signIn(page) {
  await page.getByRole("button", { name: "Login" }).click();
  await page.locator("#id_WebFig").click();
  await side(page, "Interfaces").waitFor();
}

export async function cancelPasswordPrompt(page, timeout = 60000) {
  try {
    await page.waitForURL(/Password\.Change_Now/, { timeout });
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.waitForURL(u => !/Password\.Change_Now/.test(u.toString()));
  } catch { /* prompt not shown */ }
}

// Sidebar: top-level item, optional flyout item.
export function side(page, name) {
  return page.locator(`span.text[data-name="${name}"]`).first();
}
export function fly(page, href) { return page.locator(`a[role=menuitem][href="${href}"]`).first(); }
export async function go(page, top, href) {
  await side(page, top).click();
  if (href) await fly(page, href).click();
  await page.waitForTimeout(800);
}
export function tab(page, title) { return page.locator(`main a.btn[role=tab][title="${title}"]`); }
export function tool(page, label) {
  return page.locator("main .wndw--tools").first().getByText(label, { exact: true }).first();
}
export function row(page, text) { return page.locator('main table tbody tr', { hasText: text }).first(); }
export function rowBox(page, text) { return row(page, text).locator('input[type=checkbox]'); }
export function allBox(page) { return page.locator('main table thead input[type=checkbox]').first(); }
export function field(page, label) {
  return page.locator('main div.f-item', { has: page.locator('label, legend', { hasText: new RegExp(`^${label}$`) }) })
    .locator('input[type=text], input:not([type]), select, textarea').first();
}
export function button(page, name) { return page.getByRole('button', { name, exact: true }); }

export function fitem(page, label) {
  return page.locator("main div.f-item", { has: page.locator("label, legend", { hasText: new RegExp(`^${label}$`) }) }).first();
}
// Fields that start collapsed show only a + button; students click it first.
export const plusClicked = new Set();
export async function setField(page, label, value) {
  await expand(page, label);
  const f = field(page, label);
  if (await f.evaluate(e => e.tagName) === 'SELECT') await f.selectOption({ label: value });
  else await f.fill(value);
}

// Mark elements with numbered red outlines, save a PNG (WebFig has no dark theme).
export async function shot(page, name, marks = [], h = 420) {
  await page.waitForTimeout(700);
  // Hide WebFig's "Removed"/"Added" toasts: they are leftovers of earlier clicks.
  await page.evaluate(() => document.querySelectorAll('body *').forEach(e => {
    if (getComputedStyle(e).position === 'fixed' && e.children.length < 6 &&
        /^(Removed|Added|Saved|Changed|Updated|Applied)\b/.test(e.textContent.trim())) e.style.visibility = 'hidden';
  }));
  const measure = async () => {
    const out = [];
    for (const m of marks) {
      const b = await m.boundingBox();
      if (b) out.push({ ...b, width: Math.min(b.width, W - b.x - 16) });
    }
    return out;
  };
  let boxes = await measure();
  // Long forms: if a mark is off screen, grow the window so the whole form shows.
  let tall = false;
  if (boxes.length < marks.length || boxes.some(b => b.y < 60 || b.y + b.height > H)) {
    tall = true;
    await page.setViewportSize({ width: W, height: TALL });
    await page.waitForTimeout(600);
    boxes = await measure();
    if (boxes.length < marks.length || boxes.some(b => b.y < 60 || b.y + b.height > TALL)) {
      await page.evaluate(() => document.querySelectorAll("main *").forEach(e => { if (e.scrollTop) e.scrollTop = 0; }));
      await page.waitForTimeout(300);
      boxes = await measure();
    }
    h = Math.min(TALL, Math.max(h, ...boxes.map(b => b.y + b.height + 24)));
  }
  // Always show every mark, down to the OK button at the bottom of a form.
  if (boxes.length) h = Math.min(tall ? TALL : H, Math.max(h, ...boxes.map(b => b.y + b.height + 16)));
  await page.evaluate(bs => {
    bs.forEach((b, i) => {
      const d = document.createElement('div');
      d.className = 'guide-mark';
      Object.assign(d.style, { position: 'fixed', left: b.x - 3 + 'px', top: b.y - 3 + 'px',
        width: b.width + 6 + 'px', height: b.height + 6 + 'px', border: '2.5px solid #e5484d',
        borderRadius: '5px', zIndex: 99999, pointerEvents: 'none' });
      if (bs.length > 1) {
        const n = document.createElement('span');
        n.textContent = i + 1;
        Object.assign(n.style, { position: 'absolute', right: '-11px', top: '-11px', width: '18px', height: '18px',
          borderRadius: '50%', background: '#e5484d', color: '#fff', font: '700 11px/18px system-ui, sans-serif',
          textAlign: 'center' });
        d.appendChild(n);
      }
      document.body.appendChild(d);
    });
  }, boxes);
  await page.screenshot({ path: `${OUT}/${name}.png`, clip: { x: 0, y: 0, width: W, height: h } });
  await page.evaluate(() => document.querySelectorAll('.guide-mark').forEach(e => e.remove()));
  if (tall) { await page.setViewportSize({ width: W, height: H }); await page.waitForTimeout(400); }
  console.log('shot', name);
}

// Open a collapsed form section (General, Advanced, Action, ...).
export async function section(page, name) {
  const h = page.locator('main').getByText(name, { exact: true }).filter({ visible: true }).first();
  await h.click(); await page.waitForTimeout(400);
}
// Click + on a collapsed field (if it is collapsed).
export async function expand(page, label) {
  // Some fields have nested +: one for the field, one for its first part (AS).
  const fi = fitem(page, label);
  for (let i = 0; i < 3; i++) {
    if (await fi.locator("input:not(.btn-not), select, textarea").first().isVisible().catch(() => false)) return;
    const plus = fi.locator("button.btn-plus:visible:enabled").first();
    if (!(await plus.count())) return;
    await plus.click(); plusClicked.add(label); await page.waitForTimeout(300);
  }
}
// Tick options of a checkbox group field (Redistribute, Connection State, ...).
export async function checks(page, label, options) {
  await expand(page, label);
  for (const o of options) {
    const c = checkOpt(page, label, o);
    if (!(await c.locator("input").isChecked())) await c.locator("label").click();
    if (!(await c.locator("input").isChecked())) throw new Error(`${label}: ${o} not ticked`);
  }
}
export function checkOpt(page, label, o) {
  return fitem(page, label).locator('span.check', { hasText: new RegExp(`^${o}$`) });
}
// Two-input rows (Max Limit upload / download).
export function pairField(page, label, i) { return fitem(page, label).locator('input[type=text], input:not([type])').nth(i); }

// RouterOS REST API (read-only checks of what the WebFig steps did).
export async function rest(r, path) {
  const res = await fetch(`${ROUTER[r]}/rest${path}`, { headers: { authorization: 'Basic ' + Buffer.from('admin:').toString('base64') } });
  if (!res.ok) throw new Error(`REST ${r} ${path}: ${res.status}`);
  return res.json();
}
