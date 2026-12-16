// Replays Labs 2-15 in WebFig and takes their screenshots. Each lab runs on a
// lab container started with LAB=<n>.   ./run.sh labs.mjs <stage>
// A failed step throws: the guide is wrong.
import { openBrowser, login, signIn, shot, side, fly, go, tab, tool, row, field, fitem,
  setField, button, plusClicked, section, expand, checks, checkOpt, pairField, rest } from './lib.mjs';

const stage = process.argv[2];
const b = await openBrowser();
const sess = {};
async function open(r) {
  if (!sess[r]) { sess[r] = await login(b, r); await signIn(sess[r].page); }
  return sess[r].page;
}
const expectRows = async (page, texts, timeout = 15000) => { for (const t of texts) await row(page, t).waitFor({ timeout }); };
const hdr = (page, name) => page.locator('main').getByText(name, { exact: true }).filter({ visible: true }).first();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const logPlus = () => { if (plusClicked.size) console.log('  + fields:', [...plusClicked].join(', ')), plusClicked.clear(); };

// List fields (Interfaces, Networks, ...): one combobox per value, + adds a row.
async function listSet(page, label, values) {
  await expand(page, label);
  for (const [i, v] of values.entries()) {
    const inputs = fitem(page, label).locator('input[role=combobox], input[type=text]');
    if (i > 0) { await fitem(page, label).locator('button.btn-plus').last().click(); await sleep(300); }
    await inputs.nth(i).fill(v);
    await inputs.nth(i).press('Tab');
  }
}
async function select(page, label, value) {
  await expand(page, label);
  const f = field(page, label);
  if (await f.evaluate(e => e.tagName) === 'SELECT') {
    const opts = await f.locator('option').allInnerTexts();
    const o = opts.find(t => t.trim() === value) ?? opts.find(t => t.includes(`(${value})`));
    if (!o) throw new Error(`${label}: no option ${value} in ${opts}`);
    await f.selectOption({ label: o.trim() });
  } else { await f.fill(value); await f.press('Tab'); }
}
const mk = (page, marks) => marks.map(l => typeof l === 'string' ? fitem(page, l) : l);
// New form: fill() fills it; marks = labels to outline; then OK.
async function form(page, fill, name, marks = [], h = 560) {
  await tool(page, 'New').click();
  await button(page, 'OK').waitFor(); await sleep(500);
  await fill();
  logPlus();
  if (name) await shot(page, name, [...mk(page, marks), button(page, 'OK')], h);
  await button(page, 'OK').click();
  await page.locator('main table').first().waitFor();
  await sleep(500);
}
// Open an existing row (click it), change it, OK.
async function edit(page, text, fill, name, marks = [], h = 560) {
  await row(page, text).locator('td').filter({ hasText: text }).first().click();
  await button(page, 'OK').waitFor(); await sleep(600);
  await fill();
  logPlus();
  if (name) await shot(page, name, [...mk(page, marks), button(page, 'OK')], h);
  await button(page, 'OK').click();
  await page.locator('main table').first().waitFor();
  await sleep(500);
}
async function until(what, fn, timeout = 120000) {
  const end = Date.now() + timeout; let last;
  while (Date.now() < end) { try { last = await fn(); if (last) return last; } catch (e) { last = e; } await sleep(3000); }
  throw new Error(`timed out: ${what} (${JSON.stringify(last)})`);
}
const routes = async r => (await rest(r, '/ip/route')).filter(x => x.active === 'true');
const routeTo = async (r, dst) => (await routes(r)).find(x => x['dst-address'] === dst);
const gwIs = (r, dst, gw) => async () => ((await routeTo(r, dst))?.gateway ?? '').startsWith(gw);
async function addAddresses(page, list, shotName) {
  await go(page, 'IP', '#IP:Addresses');
  for (const [i, [a, ifc]] of list.entries()) {
    await form(page, async () => { await setField(page, 'Address', a); await select(page, 'Interface', ifc); },
      i === 0 && shotName, ['Address', 'Interface']);
    await expectRows(page, [a]);
  }
}
async function ospfSetup(page, id, templates, shots = false) {
  await go(page, 'Routing', '#Routing:OSPF');
  await tab(page, 'Instances').click();
  if (shots) await shot(page, 'ospf-1-instances', [side(page, 'Routing'), tab(page, 'Instances'), tool(page, 'New')]);
  await form(page, async () => { await setField(page, 'Name', 'ospf1'); await setField(page, 'Router ID', id); },
    shots && 'ospf-2-instance-form', ['Name', 'Router ID']);
  await expectRows(page, ['ospf1']);
  await tab(page, 'Areas').click();
  await form(page, async () => {
    await setField(page, 'Name', 'backbone'); await select(page, 'Instance', 'ospf1'); await setField(page, 'Area ID', '0.0.0.0');
  }, shots && 'ospf-3-area-form', ['Name', 'Instance', 'Area ID']);
  await expectRows(page, ['backbone']);
  await tab(page, 'Interface Templates').click();
  for (const t of templates) {
    await form(page, async () => {
      await listSet(page, 'Networks', t.nets);
      await select(page, 'Area', 'backbone');
      if (t.type) await select(page, 'Network Type', t.type);
    }, shots && t.shot, ['Area', 'Networks', ...(t.type ? ['Network Type'] : [])]);
  }
  await expectRows(page, ['backbone']);
}
async function bgpSetup(page, as, id, peers, shots) {
  await go(page, 'Routing', '#Routing:BGP');
  await tab(page, 'Instances').click();
  if (shots) await shot(page, 'bgp-1-instances', [side(page, 'Routing'), tab(page, 'Instances'), tool(page, 'New')]);
  await form(page, async () => {
    await setField(page, 'Name', 'bgp1'); await setField(page, 'AS', as); await setField(page, 'Router ID', id);
  }, shots && 'bgp-2-instance-form', ['Name', 'Router ID', 'AS']);
  await expectRows(page, ['bgp1']);
  await tab(page, 'Connections').click();
  for (const [i, [name, addr, ras]] of peers.entries()) {
    const sh = shots && i === 0;
    await form(page, async () => {
      await setField(page, 'Name', name);
      await select(page, 'Instance', 'bgp1');
      await setField(page, 'Remote Address', addr);
      await setField(page, 'Remote AS', ras);
      if (sh) await shot(page, 'bgp-3-connection-form', ['Name', 'Instance', 'Remote Address', 'Remote AS'].map(l => fitem(page, l)), 700);
      await section(page, 'Extra');
      await checks(page, 'Output Redistribute', ['connected']);
      await fitem(page, 'Output Redistribute').scrollIntoViewIfNeeded();
    }, sh && 'bgp-4-redistribute', [hdr(page, 'Extra'), checkOpt(page, 'Output Redistribute', 'connected')], 700);
    await expectRows(page, [name]);
  }
}
async function natMasq(page, ifc, prefix) {
  await side(page, 'IP').click();
  await shot(page, `${prefix}-2-menu`, [side(page, 'IP'), fly(page, '#IP:Firewall')], 640);
  await fly(page, '#IP:Firewall').click(); await sleep(800);
  await tab(page, 'NAT').click();
  await shot(page, `${prefix}-3-nat-tab`, [tab(page, 'NAT'), tool(page, 'New')]);
  await form(page, async () => {
    await select(page, 'Chain', 'srcnat');
    await select(page, 'Out. Interface', ifc);
    await shot(page, `${prefix}-4-general`, [fitem(page, 'Chain'), fitem(page, 'Out. Interface')], 700);
    await section(page, 'Action');
    await select(page, 'Action', 'masquerade');
    await fitem(page, 'Action').scrollIntoViewIfNeeded();
  }, `${prefix}-5-action`, [hdr(page, 'Action'), 'Action'], 700);
  await expectRows(page, ['masquerade']);
}
// Read-only view of a form's status fields (open, shoot, Cancel).
async function peek(page, text, name, marks, sectionName) {
  await row(page, text).locator('td').filter({ hasText: text }).first().click();
  await page.locator('main').getByText('General', { exact: true }).first().waitFor(); await sleep(800);
  if (sectionName) { await page.locator('main').getByText(sectionName, { exact: true }).filter({ visible: true }).last().click(); await sleep(600); }
  const m = mk(page, marks);
  await m[0].scrollIntoViewIfNeeded();
  await shot(page, name, m, 700);
  const txt = (await page.locator('main').innerText()).split('\n').filter(Boolean).join(' | ');
  const cancel = button(page, 'Cancel');
  if (await cancel.isVisible().catch(() => false)) await cancel.click(); else await page.getByText('Close', { exact: true }).filter({ visible: true }).first().click();
  await sleep(600);
  return txt;
}
async function wgKey(r, ifc) { return (await rest(r, '/interface/wireguard')).find(x => x.name === ifc)['public-key']; }

const stages = {
  // ---------- Lab 2: RIP (triangle) ----------
  async rip() {
    for (const r of ['R1', 'R2', 'R3']) {
      const page = await open(r); const s = r === 'R1';
      await side(page, 'Routing').click();
      if (s) await shot(page, 'rip-1-menu', [side(page, 'Routing'), fly(page, '#Routing:RIP')], 640);
      await fly(page, '#Routing:RIP').click(); await sleep(800);
      await tab(page, 'Instance').click();
      if (s) await shot(page, 'rip-2-instances', [tab(page, 'Instance'), tool(page, 'New')]);
      await form(page, async () => {
        await setField(page, 'Name', 'rip1');
        await checks(page, 'Redistribute', ['connected']);
      }, s && 'rip-3-instance-form', ['Name', checkOpt(page, 'Redistribute', 'connected')]);
      await expectRows(page, ['rip1']);
      await tab(page, 'Interface Templates').click();
      await form(page, async () => {
        await select(page, 'Instance', 'rip1');
        await listSet(page, 'Interfaces', ['ether3', 'ether4']);
      }, s && 'rip-4-template-form', ['Instance', 'Interfaces']);
      await expectRows(page, ['rip1']);
      if (s) await shot(page, 'rip-5-templates', [row(page, 'rip1')]);
    }
  },
  async ripcheck() {
    await until('R1 learns 192.168.3.0/24 by RIP', async () => (await routeTo('R1', '192.168.3.0/24'))?.rip === 'true');
    await until('R1 learns 192.168.2.0/24 by RIP', async () => (await routeTo('R1', '192.168.2.0/24'))?.rip === 'true');
    const page = await open('R1');
    await go(page, 'Routing', '#Routing:RIP'); await tab(page, 'Neighbors').click();
    await expectRows(page, ['10.0.12.2', '10.0.13.2'], 60000);
    await shot(page, 'rip-6-neighbors', [tab(page, 'Neighbors'), row(page, '10.0.12.2'), row(page, '10.0.13.2')]);
    await go(page, 'IP', '#IP:Routes');
    await expectRows(page, ['192.168.2.0/24', '192.168.3.0/24']);
    await shot(page, 'rip-7-routes', [row(page, '192.168.2.0/24'), row(page, '192.168.3.0/24')]);
  },
  async ripcut() { // after: cable cut R1 R3
    await until('R1 reaches 192.168.3.0/24 through R2', gwIs('R1', '192.168.3.0/24', '10.0.12.2'), 240000);
    const page = await open('R1');
    await go(page, 'IP', '#IP:Routes');
    await expectRows(page, ['192.168.3.0/24']);
    await shot(page, 'rip-8-routes-cut', [row(page, '192.168.3.0/24')]);
  },
  // ---------- Lab 3: OSPF (square) ----------
  async ospf() {
    const plan = {
      R1: ['1.1.1.1', ['192.168.1.0/24', '10.0.12.0/30', '10.0.14.0/30']],
      R2: ['2.2.2.2', ['10.0.12.0/30', '10.0.23.0/30']],
      R3: ['3.3.3.3', ['192.168.3.0/24', '10.0.23.0/30', '10.0.34.0/30']],
      R4: ['4.4.4.4', ['10.0.14.0/30', '10.0.34.0/30']],
    };
    for (const [r, [id, nets]] of Object.entries(plan))
      await ospfSetup(await open(r), id, [{ nets, shot: 'ospf-4-template-form' }], r === 'R1');
  },
  async ospfcheck() {
    const to3 = async () => (await routes('R1')).filter(x => x['dst-address'] === '192.168.3.0/24');
    await until('R1 has two paths to 192.168.3.0/24', async () => (await to3()).length === 2, 120000);
    console.log('R1 route', JSON.stringify((await to3()).map(x => [x.gateway, x.ecmp])));
    const page = await open('R1');
    await go(page, 'Routing', '#Routing:OSPF'); await tab(page, 'Neighbors').click();
    await expectRows(page, ['10.0.12.2', '10.0.14.2'], 60000);
    await shot(page, 'ospf-5-neighbors', [tab(page, 'Neighbors'), row(page, '10.0.12.2'), row(page, '10.0.14.2')]);
    await go(page, 'IP', '#IP:Routes');
    await expectRows(page, ['192.168.3.0/24']);
    { const rs = page.locator('main table tbody tr', { hasText: '192.168.3.0/24' }); await shot(page, 'ospf-6-routes', [rs.nth(0), rs.nth(1)]); }
  },
  async ospfcut() { // after: cable cut R1 R2
    await until('R1 uses R4 only', async () => { const r = (await routes('R1')).filter(x => x['dst-address'] === '192.168.3.0/24'); return r.length === 1 && r[0].gateway.startsWith('10.0.14.2'); }, 60000);
    const page = await open('R1');
    await go(page, 'IP', '#IP:Routes');
    await expectRows(page, ['192.168.3.0/24']);
    await shot(page, 'ospf-7-routes-cut', [row(page, '192.168.3.0/24')]);
  },
  // ---------- Lab 4: Dijkstra ----------
  async dijkstra() {
    const page = await open('R1');
    await go(page, 'Routing', '#Routing:OSPF'); await tab(page, 'Interface Templates').click();
    await expectRows(page, ['ether3', 'ether4']);
    await shot(page, 'dj-1-templates', [tab(page, 'Interface Templates'), row(page, 'ether3'), row(page, 'ether4')]);
    await until('R1 route to 192.168.5.0/24 via R2', gwIs('R1', '192.168.5.0/24', '10.0.12.2'));
    await go(page, 'IP', '#IP:Routes');
    await expectRows(page, ['192.168.5.0/24']);
    await shot(page, 'dj-2-routes', [row(page, '192.168.5.0/24')]);
    const t = await peek(page, '192.168.5.0/24', 'dj-3-route-metric', ['Gateway', 'OSPF Metric'], 'OSPF').catch(async e => { console.log('peek', e.message); return ''; });
    console.log('route form', t);
  },
  async djcost() {
    for (const [r, ifc] of [['R3', 'ether4'], ['R4', 'ether3']]) {
      const page = await open(r);
      await go(page, 'Routing', '#Routing:OSPF'); await tab(page, 'Interface Templates').click();
      await expectRows(page, [ifc]);
      if (r === 'R3') await shot(page, 'dj-4-r3-templates', [row(page, ifc)]);
      await edit(page, ifc, async () => { await setField(page, 'Cost', '100'); }, r === 'R3' && 'dj-5-cost-form', ['Cost'], 700);
    }
    await until('R1 route to 192.168.5.0/24 via R2 again', gwIs('R1', '192.168.5.0/24', '10.0.12.2'));
    console.log('R1 route', JSON.stringify((await rest('R1', '/routing/route')).filter(x => x['dst-address'] === '192.168.5.0/24')));
  },
  // ---------- Lab 5: BGP ----------
  async bgp() {
    await bgpSetup(await open('R1'), '65001', '1.1.1.1', [['to-R2', '10.0.12.2', '65002']], true);
    await bgpSetup(await open('R2'), '65002', '2.2.2.2',
      [['to-R1', '10.0.12.1', '65001'], ['to-R3', '10.0.23.2', '65003'], ['to-R4', '10.0.24.2', '65004']], false);
    const page = await open('R2');
    await shot(page, 'bgp-5-connections', [row(page, 'to-R1'), row(page, 'to-R3'), row(page, 'to-R4')]);
  },
  async bgpcheck() {
    await until('R1 learns 203.0.113.0/24 by BGP', async () => (await routeTo('R1', '203.0.113.0/24'))?.bgp === 'true', 180000);
    const page = await open('R2');
    await go(page, 'Routing', '#Routing:BGP'); await tab(page, 'Sessions').click();
    await expectRows(page, ['10.0.12.1', '10.0.23.2', '10.0.24.2'], 120000);
    await shot(page, 'bgp-6-sessions', [tab(page, 'Sessions'), page.locator('main table').first()]);
    await until('R2 has both paths', async () => (await rest('R2', '/routing/route')).filter(x => x['dst-address'] === '203.0.113.0/24' && x.bgp === 'true').length >= 2, 120000);
    console.log('R2 paths', JSON.stringify((await rest('R2', '/routing/route')).filter(x => x['dst-address'] === '203.0.113.0/24').map(x => [x.gateway, x.active, x['bgp.as-path']])));
    await go(page, 'IP', '#IP:Routes');
    await expectRows(page, ['203.0.113.0/24']);
    { const rs = page.locator('main table tbody tr', { hasText: '203.0.113.0/24' }); await rs.nth(1).waitFor(); await shot(page, 'bgp-7-r2-routes', [rs.nth(0), rs.nth(1)]); }
    const t = await peek(page, '203.0.113.0/24', 'bgp-8-as-path', ['Gateway', 'AS Path'], 'BGP').catch(e => { console.log('peek', e.message); return ''; });
    console.log('route form', t);
    const p1 = await open('R1');
    await go(p1, 'IP', '#IP:Routes');
    await expectRows(p1, ['203.0.113.0/24']);
    await shot(p1, 'bgp-9-r1-routes', [row(p1, '203.0.113.0/24')]);
  },
  async bgpcut() { // after: cable cut R2 R4
    await until('R2 reaches 203.0.113.0/24 through R3', gwIs('R2', '203.0.113.0/24', '10.0.23.2'), 240000);
    const page = await open('R2');
    await go(page, 'IP', '#IP:Routes');
    await expectRows(page, ['203.0.113.0/24']);
    await shot(page, 'bgp-10-r2-routes-cut', [page.locator('main table tbody tr', { hasText: '203.0.113.0/24' }).first()]);
  },
  // ---------- Lab 6: STP ----------
  async stp() {
    const ports = { R1: ['ether2', 'ether3', 'ether4'], R2: ['ether2', 'ether3'], R3: ['ether2', 'ether3'], R4: ['ether2', 'ether3', 'ether4'] };
    for (const [r, ifs] of Object.entries(ports)) {
      const page = await open(r); const s = r === 'R1';
      await side(page, 'Bridge').click(); await sleep(800);
      if (s) await shot(page, 'stp-1-bridge', [side(page, 'Bridge'), tool(page, 'New')]);
      await form(page, async () => {
        await setField(page, 'Name', 'bridge1');
        if (s) {
          await section(page, 'STP');
          await select(page, 'Priority', '1000');
          await fitem(page, 'Priority').scrollIntoViewIfNeeded();
          await shot(page, 'stp-2-bridge-form', [hdr(page, 'STP'), fitem(page, 'Protocol Mode'), fitem(page, 'Priority')], 700);
        }
        await section(page, 'MLAG');
        await select(page, 'Peer Port', 'none');
        await fitem(page, 'Peer Port').scrollIntoViewIfNeeded();
      }, s && 'stp-2b-mlag', [hdr(page, 'MLAG'), 'Peer Port'], 700);
      await expectRows(page, ['bridge1']);
      await tab(page, 'Ports').click(); await sleep(600);
      if (s) await shot(page, 'stp-3-ports-tab', [tab(page, 'Ports'), tool(page, 'New')]);
      for (const [i, ifc] of ifs.entries()) {
        await form(page, async () => {
          await select(page, 'Interface', ifc);
          await select(page, 'Bridge', 'bridge1');
        }, s && i === 0 && 'stp-4-port-form', ['Interface', 'Bridge']);
        await expectRows(page, [ifc]);
      }
      if (s) await shot(page, 'stp-5-ports', ifs.map(i => row(page, i)));
    }
  },
  async stpcheck() {
    await until('SW4 ether4 alternate', async () => (await rest('R4', '/interface/bridge/port')).find(p => p.interface === 'ether4')?.role === 'alternate-port', 60000);
    const page = await open('R4');
    await side(page, 'Bridge').click(); await sleep(800);
    const t = await peek(page, 'bridge1', 'stp-6-sw4-bridge', ['Root Bridge ID', 'Root Port'], 'Status');
    console.log('bridge form', t.slice(t.indexOf('Status')));
    await tab(page, 'Ports').click(); await sleep(800);
    await peek(page, 'ether4', 'stp-7-sw4-ether4', ['Forwarding', 'Role'], 'Status');
  },
  async stpcut() { // after: cable cut SW2 SW4
    await until('SW4 ether4 root port', async () => (await rest('R4', '/interface/bridge/port')).find(p => p.interface === 'ether4')?.role === 'root-port', 60000);
    const page = await open('R4');
    await side(page, 'Bridge').click(); await sleep(800);
    await tab(page, 'Ports').click(); await sleep(800);
    await peek(page, 'ether4', 'stp-8-sw4-ether4-cut', ['Forwarding', 'Role'], 'Status');
  },
  // ---------- Lab 7: NAT ----------
  async natbefore() {
    const p2 = await open('R2');
    await go(p2, 'IP', '#IP:Routes');
    await expectRows(p2, ['100.64.0.0/30', '203.0.113.0/24']);
    if (await row(p2, '192.168.1.0/24').count()) throw new Error('ISP should not know 192.168.1.0/24');
    await shot(p2, 'nat-1-isp-routes', [row(p2, '100.64.0.0/30'), row(p2, '203.0.113.0/24')]);
  },
  async nat() { await natMasq(await open('R1'), 'ether3', 'nat'); },
  async natafter() {
    const page = await open('R1');
    await go(page, 'IP', '#IP:Firewall'); await tab(page, 'NAT').click();
    await expectRows(page, ['masquerade']);
    await shot(page, 'nat-6-counters', [row(page, 'masquerade')]);
  },
  // ---------- Lab 8: port forwarding ----------
  async portfwd() {
    const page = await open('R1');
    await go(page, 'IP', '#IP:Firewall'); await tab(page, 'NAT').click();
    await shot(page, 'fwd-1-nat-tab', [tab(page, 'NAT'), row(page, 'masquerade'), tool(page, 'New')]);
    await form(page, async () => {
      await select(page, 'Chain', 'dstnat');
      await setField(page, 'Dst. Address', '100.64.0.2');
      await select(page, 'Protocol', 'tcp');
      await setField(page, 'Dst. Port', '8080');
      await select(page, 'In. Interface', 'ether3');
      await shot(page, 'fwd-2-general', ['Chain', 'Dst. Address', 'Protocol', 'Dst. Port', 'In. Interface'].map(l => fitem(page, l)), 700);
      await section(page, 'Action');
      await select(page, 'Action', 'dst-nat');
      await setField(page, 'To Addresses', '192.168.1.10');
      await setField(page, 'To Ports', '80');
      await fitem(page, 'To Ports').scrollIntoViewIfNeeded();
    }, 'fwd-3-action', [hdr(page, 'Action'), 'Action', 'To Addresses', 'To Ports'], 700);
    await expectRows(page, ['dst-nat']);
  },
  async portfwdafter() {
    const page = await open('R1');
    await go(page, 'IP', '#IP:Firewall'); await tab(page, 'NAT').click();
    await expectRows(page, ['dst-nat']);
    await shot(page, 'fwd-4-counters', [row(page, 'dst-nat')]);
  },
  // ---------- Lab 9: failover ----------
  async failover() {
    const page = await open('R1');
    await go(page, 'IP', '#IP:Routes');
    await shot(page, 'fo-1-routes', [side(page, 'IP'), tool(page, 'New')]);
    await form(page, async () => {
      await setField(page, 'Dst. Address', '0.0.0.0/0');
      await setField(page, 'Gateway', '100.64.1.1');
      await setField(page, 'Comment', 'ISP1');
    }, 'fo-2-route1-form', ['Comment', 'Dst. Address', 'Gateway'], 700);
    await form(page, async () => {
      await setField(page, 'Dst. Address', '0.0.0.0/0');
      await setField(page, 'Gateway', '100.64.2.1');
      await setField(page, 'Distance', '2');
      await setField(page, 'Comment', 'ISP2 (backup)');
    }, 'fo-3-route2-form', ['Comment', 'Dst. Address', 'Gateway', 'Distance'], 700);
    await expectRows(page, ['100.64.1.1', '100.64.2.1']);
    await shot(page, 'fo-4-two-routes', [row(page, '100.64.1.1'), row(page, '100.64.2.1')]);
  },
  async fodead() { // ISP1 off, no check-gateway: route stays active
    const page = await open('R1');
    await go(page, 'IP', '#IP:Routes');
    await sleep(15000);
    if (!(await gwIs('R1', '0.0.0.0/0', '100.64.1.1')())) throw new Error('route to ISP1 should still be active');
    await page.reload(); await page.locator('main table').first().waitFor(); await sleep(1500);
    await shot(page, 'fo-5-routes-isp1-off', [row(page, '100.64.1.1'), row(page, '100.64.2.1')]);
  },
  async focheck() {
    const page = await open('R1');
    await go(page, 'IP', '#IP:Routes');
    await edit(page, '100.64.1.1', async () => { await select(page, 'Check Gateway', 'ping'); }, 'fo-6-check-gateway', ['Gateway', 'Check Gateway'], 700);
    console.log('routes', JSON.stringify((await rest('R1', '/ip/route')).filter(x => x['dst-address'] === '0.0.0.0/0').map(x => [x.gateway, x['check-gateway'], x.active])));
  },
  async foafter() { // ISP1 off again, now with check-gateway
    await until('backup route takes over', gwIs('R1', '0.0.0.0/0', '100.64.2.1'), 90000);
    const page = await open('R1');
    await go(page, 'IP', '#IP:Routes');
    await page.reload(); await page.locator('main table').first().waitFor(); await sleep(1500);
    await shot(page, 'fo-7-routes-failover', [row(page, '100.64.1.1'), row(page, '100.64.2.1')]);
  },
  async foback() { await until('ISP1 route back', gwIs('R1', '0.0.0.0/0', '100.64.1.1'), 90000); },
  // ---------- Lab 10: firewall ----------
  async firewall() {
    const page = await open('R1');
    await go(page, 'IP', '#IP:Firewall');
    await tab(page, 'Filter Rules').click();
    await shot(page, 'fw-1-filter-tab', [side(page, 'IP'), tab(page, 'Filter Rules'), tool(page, 'New')]);
    await form(page, async () => {
      await setField(page, 'Comment', 'allow replies');
      await select(page, 'Chain', 'forward');
      await checks(page, 'Connection State', ['established', 'related']);
      await fitem(page, 'Connection State').scrollIntoViewIfNeeded();
      await shot(page, 'fw-2-rule1-general', [fitem(page, 'Comment'), fitem(page, 'Chain'), fitem(page, 'Connection State')], 700);
      await section(page, 'Action');
      await select(page, 'Action', 'accept');
      await fitem(page, 'Action').scrollIntoViewIfNeeded();
    }, 'fw-3-rule1-action', [hdr(page, 'Action'), 'Action'], 700);
    await expectRows(page, ['allow replies']);
    await form(page, async () => {
      await setField(page, 'Comment', 'LAN to anywhere');
      await select(page, 'Chain', 'forward');
      await select(page, 'In. Interface', 'ether2');
      await shot(page, 'fw-4-rule2-general', ['Comment', 'Chain', 'In. Interface'].map(l => fitem(page, l)), 700);
      await section(page, 'Action');
      await select(page, 'Action', 'accept');
    });
    await expectRows(page, ['LAN to anywhere']);
    await form(page, async () => {
      await setField(page, 'Comment', 'web to DMZ server');
      await select(page, 'Chain', 'forward');
      await setField(page, 'Dst. Address', '172.16.0.10');
      await select(page, 'Protocol', 'tcp');
      await setField(page, 'Dst. Port', '80');
      await shot(page, 'fw-5-rule3-general', ['Comment', 'Chain', 'Dst. Address', 'Protocol', 'Dst. Port'].map(l => fitem(page, l)), 700);
      await section(page, 'Action');
      await select(page, 'Action', 'accept');
    });
    await expectRows(page, ['web to DMZ server']);
    await form(page, async () => {
      await setField(page, 'Comment', 'drop the rest');
      await select(page, 'Chain', 'forward');
      await section(page, 'Action');
      await select(page, 'Action', 'drop');
      await fitem(page, 'Action').scrollIntoViewIfNeeded();
    }, 'fw-6-rule4', ['Comment', 'Chain', hdr(page, 'Action'), 'Action'], 700);
    await expectRows(page, ['drop the rest']);
    await shot(page, 'fw-7-rules', ['allow replies', 'LAN to anywhere', 'web to DMZ server', 'drop the rest'].map(t => row(page, t)));
  },
  async fwafter() {
    const page = await open('R1');
    await go(page, 'IP', '#IP:Firewall'); await tab(page, 'Filter Rules').click();
    await expectRows(page, ['drop the rest']);
    await shot(page, 'fw-8-counters', [row(page, 'drop the rest')]);
  },
  // ---------- Lab 11: bandwidth ----------
  async queue() {
    const page = await open('R1');
    await side(page, 'Queues').click(); await sleep(800);
    await tab(page, 'Simple Queues').click();
    await shot(page, 'q-1-simple', [side(page, 'Queues'), tab(page, 'Simple Queues'), tool(page, 'New')]);
    for (const [name, ip, lim] of [['pc1-limit', '192.168.1.11', '256k'], ['pc2-limit', '192.168.1.12', '512k']]) {
      await form(page, async () => {
        await setField(page, 'Name', name);
        await listSet(page, 'Target', [ip]);
        await pairField(page, 'Max Limit', 0).fill(lim);
        await pairField(page, 'Max Limit', 1).fill(lim);
      }, name === 'pc1-limit' && 'q-2-form', ['Name', 'Target', 'Max Limit'], 600);
      await expectRows(page, [name]);
    }
  },
  async qafter() {
    const page = await open('R1');
    await side(page, 'Queues').click(); await sleep(800);
    await expectRows(page, ['pc1-limit', 'pc2-limit']);
    await shot(page, 'q-3-list', [row(page, 'pc1-limit'), row(page, 'pc2-limit')]);
  },
  // ---------- Lab 12: DNS ----------
  async dns() {
    const page = await open('R1');
    await go(page, 'IP', '#IP:DNS');
    await listSet(page, 'Servers', ['203.0.113.53']);
    const fi = fitem(page, 'Allow Remote Requests');
    const cb = fi.locator('input[type=checkbox]').first();
    if (!(await cb.isChecked())) await fi.locator('label').first().click();
    if (!(await cb.isChecked())) throw new Error('Allow Remote Requests not ticked');
    logPlus();
    await shot(page, 'dns-1-settings', [side(page, 'IP'), fitem(page, 'Servers'), fi, button(page, 'Apply')], 700);
    await button(page, 'Apply').click(); await sleep(1500);
    const d = await rest('R1', '/ip/dns');
    if (d['allow-remote-requests'] !== 'true' || !d.servers.includes('203.0.113.53')) throw new Error('DNS settings not applied ' + JSON.stringify(d));
    const st = page.locator('main').getByText('Static', { exact: true }).filter({ visible: true }).first();
    await shot(page, 'dns-2-static-link', [st]);
    await st.click(); await sleep(1000);
    await shot(page, 'dns-3-static', [tool(page, 'New')]);
    await form(page, async () => {
      await setField(page, 'Name', 'router.home');
      await setField(page, 'Address', '192.168.1.1');
    }, 'dns-4-static-form', ['Name', 'Address'], 700);
    await expectRows(page, ['router.home']);
    await go(page, 'IP', '#IP:DHCP_Server'); await tab(page, 'Networks').click();
    await expectRows(page, ['192.168.1.0/24']);
    await shot(page, 'dns-5-networks', [tab(page, 'Networks'), row(page, '192.168.1.0/24')]);
    await edit(page, '192.168.1.0/24', async () => { await listSet(page, 'DNS Servers', ['192.168.1.1']); },
      'dns-6-network-form', ['DNS Servers'], 700);
  },
  async dnscache() {
    const page = await open('R1');
    await go(page, 'IP', '#IP:DNS');
    const c = page.locator('main').getByText('Cache', { exact: true }).filter({ visible: true }).first();
    await c.click(); await sleep(1200);
    await expectRows(page, ['www.example.lab']);
    await shot(page, 'dns-7-cache', [row(page, 'www.example.lab')]);
  },
  // ---------- Lab 13: IPv6 ----------
  async ipv6() {
    const plan = {
      R1: [[['2001:db8:1::1/64', 'ether2'], ['2001:db8:2::1/64', 'ether3'], ['2001:db8:12::1/64', 'ether4']], [['::/0', '2001:db8:12::2']]],
      R2: [[['2001:db8:12::2/64', 'ether2'], ['2001:db8:100::1/64', 'ether3']], [['2001:db8:1::/64', '2001:db8:12::1'], ['2001:db8:2::/64', '2001:db8:12::1']]],
    };
    for (const [r, [addrs, rts]] of Object.entries(plan)) {
      const page = await open(r); const s = r === 'R1';
      await side(page, 'IPv6').click();
      if (s) await shot(page, 'v6-1-menu', [side(page, 'IPv6'), fly(page, '#IPv6:Addresses')], 640);
      await fly(page, '#IPv6:Addresses').click(); await sleep(800);
      if (s) await shot(page, 'v6-2-addresses', [tool(page, 'New')]);
      for (const [i, [a, ifc]] of addrs.entries()) {
        await form(page, async () => { await setField(page, 'Address', a); await select(page, 'Interface', ifc); },
          s && i === 0 && 'v6-3-address-form', ['Address', 'Interface', 'Advertise'], 600);
        await expectRows(page, [a]);
      }
      if (s) await shot(page, 'v6-4-r1-addresses', addrs.map(([a]) => row(page, a)));
      await go(page, 'IPv6', '#IPv6:Routes');
      for (const [i, [dst, gw]] of rts.entries()) {
        await form(page, async () => { await setField(page, 'Dst. Address', dst); await setField(page, 'Gateway', gw); },
          s && i === 0 && 'v6-5-route-form', ['Dst. Address', 'Gateway'], 600);
        await expectRows(page, [gw]);
      }
      if (s) await shot(page, 'v6-6-r1-routes', [row(page, '2001:db8:12::2')]);
    }
  },
  // ---------- Lab 14: WireGuard between branches ----------
  async vpn() {
    const peer = { R1: ['BRANCH2', 'R3', '100.64.2.2', '10.99.0.2/32', '192.168.2.0/24', '10.99.0.1/24', '10.99.0.2'],
                   R3: ['BRANCH1', 'R1', '100.64.1.2', '10.99.0.1/32', '192.168.1.0/24', '10.99.0.2/24', '10.99.0.1'] };
    for (const r of ['R1', 'R3']) {
      const page = await open(r); const s = r === 'R1';
      await side(page, 'WireGuard').click(); await sleep(800);
      if (s) await shot(page, 'vpn-1-wireguard', [side(page, 'WireGuard'), tool(page, 'New')]);
      await form(page, async () => { await setField(page, 'Name', 'wg1'); await setField(page, 'Listen Port', '13231'); },
        s && 'vpn-2-interface-form', ['Name', 'Listen Port'], 600);
      await expectRows(page, ['wg1']);
      if (s) await peek(page, 'wg1', 'vpn-3-public-key', ['Public Key']);
    }
    const key = { R1: await wgKey('R1', 'wg1'), R3: await wgKey('R3', 'wg1') };
    for (const r of ['R1', 'R3']) {
      const [other, otherR, ep, tun, lan, myaddr, gw] = peer[r];
      const page = await open(r); const s = r === 'R1';
      await side(page, 'WireGuard').click(); await sleep(800);
      await tab(page, 'Peers').click();
      if (s) await shot(page, 'vpn-4-peers', [tab(page, 'Peers'), tool(page, 'New')]);
      await form(page, async () => {
        await setField(page, 'Name', `to-${other}`);
        await select(page, 'Interface', 'wg1');
        await setField(page, 'Public Key', key[otherR]);
        await setField(page, 'Endpoint', ep);
        await setField(page, 'Endpoint Port', '13231');
        await listSet(page, 'Allowed Address', [tun, lan]);
      }, s && 'vpn-5-peer-form', ['Name', 'Interface', 'Public Key', 'Endpoint', 'Endpoint Port', 'Allowed Address'], 700);
      await expectRows(page, [`to-${other}`]);
      await addAddresses(page, [[myaddr, 'wg1']], s && 'vpn-6-address-form');
      await go(page, 'IP', '#IP:Routes');
      await form(page, async () => { await setField(page, 'Dst. Address', lan); await setField(page, 'Gateway', gw); },
        s && 'vpn-7-route-form', ['Dst. Address', 'Gateway']);
      await expectRows(page, [lan]);
    }
  },
  async vpnafter() {
    await until('handshake', async () => (await rest('R1', '/interface/wireguard/peers'))[0]['last-handshake']);
    const page = await open('R1');
    await side(page, 'WireGuard').click(); await sleep(800);
    await tab(page, 'Peers').click();
    await expectRows(page, ['to-BRANCH2']);
    await shot(page, 'vpn-8-handshake', [row(page, 'to-BRANCH2')]);
  },
  // ---------- Lab 15: physical routers + Docker ----------
  async finkey() { // R1's public key, for HW2
    const page = await open('R1');
    await side(page, 'WireGuard').click(); await sleep(800);
    await expectRows(page, ['wg-hw']);
    await shot(page, 'fin-1-wireguard', [side(page, 'WireGuard'), row(page, 'wg-hw')]);
    await peek(page, 'wg-hw', 'fin-2-r1-key', ['Listen Port', 'Public Key']);
  },
  // The physical routers' steps, replayed in WebFig on stand-ins (WinBox has the same windows).
  async hw() {
    const pcip = process.env.PCIP || '10.0.2.83';
    const h2 = await open('HW2');
    await side(h2, 'WireGuard').click(); await sleep(800);
    await form(h2, async () => { await setField(h2, 'Name', 'wg-lab'); await setField(h2, 'Listen Port', '13231'); });
    await expectRows(h2, ['wg-lab']);
    await tab(h2, 'Peers').click();
    await form(h2, async () => {
      await setField(h2, 'Name', 'to-lab');
      await select(h2, 'Interface', 'wg-lab');
      await setField(h2, 'Public Key', await wgKey('R1', 'wg-hw'));
      await setField(h2, 'Endpoint', pcip);
      await setField(h2, 'Endpoint Port', '13231');
      await listSet(h2, 'Allowed Address', ['0.0.0.0/0']);
      await setField(h2, 'Persistent Keepalive', '00:00:25');
    }, 'fin-3-hw2-peer', ['Name', 'Interface', 'Public Key', 'Endpoint', 'Endpoint Port', 'Allowed Address', 'Persistent Keepalive'], 700);
    await expectRows(h2, ['to-lab']);
    await addAddresses(h2, [['10.255.0.1/30', 'wg-lab'], ['10.1.12.2/30', 'ether2']]);
    await ospfSetup(h2, '10.10.10.2', [{ nets: ['10.255.0.0/30', '10.1.12.0/30'], type: 'ptp' }]);
    const h1 = await open('HW1');
    await addAddresses(h1, [['10.1.12.1/30', 'ether2'], ['192.168.10.1/24', 'ether3']]);
    await go(h1, 'IP', '#IP:Pool');
    await form(h1, async () => { await setField(h1, 'Name', 'dhcp-client'); await listSet(h1, 'Addresses', ['192.168.10.100-192.168.10.200']); });
    await go(h1, 'IP', '#IP:DHCP_Server'); await tab(h1, 'Networks').click();
    await form(h1, async () => { await setField(h1, 'Address', '192.168.10.0/24'); await listSet(h1, 'Gateway', ['192.168.10.1']); });
    await tab(h1, 'DHCP').click();
    await form(h1, async () => {
      await setField(h1, 'Name', 'dhcp-client'); await select(h1, 'Interface', 'ether3'); await select(h1, 'Address Pool', 'dhcp-client');
    });
    await ospfSetup(h1, '10.10.10.1', [{ nets: ['10.1.12.0/30'], type: 'ptp' }, { nets: ['192.168.10.0/24'] }]);
  },
  async finpeer() { // R1 learns HW2's key
    const page = await open('R1');
    await side(page, 'WireGuard').click(); await sleep(800);
    await tab(page, 'Peers').click();
    await shot(page, 'fin-4-peers', [tab(page, 'Peers'), tool(page, 'New')]);
    await form(page, async () => {
      await setField(page, 'Name', 'to-HW2');
      await select(page, 'Interface', 'wg-hw');
      await setField(page, 'Public Key', await wgKey('HW2', 'wg-lab'));
      await listSet(page, 'Allowed Address', ['0.0.0.0/0']);
    }, 'fin-5-r1-peer', ['Name', 'Interface', 'Public Key', 'Allowed Address'], 700);
    await expectRows(page, ['to-HW2']);
  },
  async fincheck() {
    await until('handshake', async () => (await rest('R1', '/interface/wireguard/peers'))[0]['last-handshake'], 120000);
    await until('R1 learns 192.168.10.0/24', async () => (await routeTo('R1', '192.168.10.0/24'))?.ospf === 'true', 120000);
    const page = await open('R1');
    await side(page, 'WireGuard').click(); await sleep(800);
    await tab(page, 'Peers').click();
    await expectRows(page, ['to-HW2']);
    await shot(page, 'fin-6-handshake', [row(page, 'to-HW2')]);
    await go(page, 'Routing', '#Routing:OSPF'); await tab(page, 'Neighbors').click();
    await expectRows(page, ['10.255.0.1'], 60000);
    await shot(page, 'fin-7-neighbors', [tab(page, 'Neighbors'), row(page, '10.255.0.1')]);
    await go(page, 'IP', '#IP:Routes');
    await expectRows(page, ['192.168.10.0/24']);
    await shot(page, 'fin-8-routes', [row(page, '192.168.10.0/24'), row(page, '10.1.12.0/30')]);
  },
};

try { await stages[stage](); } finally { await b.close(); }
