// Helpers that drive WebFig like a student would: click menus, fill forms,
// press OK. Each `shot` marks the elements the student must use, then saves
// the same view in light and dark (WebFig follows prefers-color-scheme when it can).
import { chromium } from 'playwright';
import fs from 'node:fs';

export const OUT = process.env.OUT || '/work/out';
fs.mkdirSync(OUT, { recursive: true });

export const ROUTER = { R1: 'http://localhost:8081', R2: 'http://localhost:8082', R3: 'http://localhost:8083' };
const W = 1100, H = 700;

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
  return page.locator('main div.f-item', { has: page.locator('label', { hasText: new RegExp(`^${label}$`) }) })
    .locator('input[type=text], input:not([type]), select, textarea').first();
}
export function button(page, name) { return page.getByRole('button', { name, exact: true }); }

export function fitem(page, label) {
  return page.locator("main div.f-item", { has: page.locator("label", { hasText: new RegExp(`^${label}$`) }) }).first();
}
// Fields that start collapsed show only a + button; students click it first.
export const plusClicked = new Set();
export async function setField(page, label, value) {
  const plus = fitem(page, label).locator("button.btn-plus");
  if (!(await fitem(page, label).locator("input, select, textarea").count()) && await plus.count()) {
    await plus.first().click(); plusClicked.add(label);
  }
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
  const boxes = [];
  for (const m of marks) {
    const b = await m.boundingBox();
    if (b) boxes.push({ ...b, width: Math.min(b.width, W - b.x - 16) });
  }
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
  console.log('shot', name);
}
