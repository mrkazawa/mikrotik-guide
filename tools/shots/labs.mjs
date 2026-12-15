// Replays Labs 2-11 in WebFig and takes their screenshots. Each lab runs on a
// lab container started with LAB=<n>.   ./run.sh labs.mjs <stage>
// A failed step throws: the guide is wrong.
import { openBrowser, login, signIn, shot, side, fly, go, tab, tool, row, rowBox, field, fitem,
  setField, button, plusClicked, section, expand, checks, checkOpt, pairField, rest } from './lib.mjs';

const stage = process.argv[2];
const b = await openBrowser();
const sess = {};
async function open(r) {
  if (!sess[r]) { sess[r] = await login(b, r); await signIn(sess[r].page); }
  return sess[r].page;
}
const expectRows = async (page, texts, timeout = 15000) => { for (const t of texts) await row(page, t).waitFor({ timeout }); };
const section_hdr = (page, name) => page.locator('main').getByText(name, { exact: true }).filter({ visible: true }).first();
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
// New form: fill() fills it; marks = labels to outline; then OK.
async function form(page, fill, name, marks = [], h = 560) {
  await tool(page, 'New').click();
  await button(page, 'OK').waitFor(); await sleep(500);
  await fill();
  logPlus();
  if (name) await shot(page, name, [...marks.map(l => typeof l === 'string' ? fitem(page, l) : l), button(page, 'OK')], h);
  await button(page, 'OK').click();
  await page.locator('main table').first().waitFor();
  await sleep(500);
}
async function until(what, fn, timeout = 120000) {
  const end = Date.now() + timeout; let last;
  while (Date.now() < end) { try { last = await fn(); if (last) return last; } catch (e) { last = e; } await sleep(3000); }
  throw new Error(`timed out: ${what} (${last})`);
}
const routes = async r => (await rest(r, '/ip/route')).filter(x => x.active === 'true');

const stages = {
  // ---------- Lab 2: RIP ----------
  async rip() {
    const plan = { R1: ['ether3'], R2: ['ether2', 'ether3'], R3: ['ether2'] };
    for (const [r, ifs] of Object.entries(plan)) {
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
        await listSet(page, 'Interfaces', ifs);
      }, (r === 'R2') && 'rip-4-template-form', ['Instance', 'Interfaces']);
      await expectRows(page, ['rip1']);
      if (r === 'R2') await shot(page, 'rip-5-templates', [row(page, 'rip1')]);
    }
    const ri = await rest('R2', '/routing/rip/interface-template');
    console.log('R2 templates', JSON.stringify(ri));
    const inst = await rest('R1', '/routing/rip/instance');
    console.log('R1 instance', JSON.stringify(inst));
  },
  async ripcheck() {
    await until('R1 learns 192.168.3.0/24 by RIP', async () => (await routes('R1')).find(x => x['dst-address'] === '192.168.3.0/24' && x.rip === 'true'));
    const page = await open('R2');
    await go(page, 'Routing', '#Routing:RIP'); await tab(page, 'Neighbors').click();
    await expectRows(page, ['10.0.12.1', '10.0.23.2'], 60000);
    await shot(page, 'rip-6-neighbors', [tab(page, 'Neighbors'), row(page, '10.0.12.1'), row(page, '10.0.23.2')]);
    const p1 = await open('R1');
    await go(p1, 'IP', '#IP:Routes');
    await expectRows(p1, ['192.168.3.0/24', '10.0.23.0/30']);
    await shot(p1, 'rip-7-routes', [row(p1, '192.168.3.0/24'), row(p1, '10.0.23.0/30')]);
  },
  // ---------- Lab 3: OSPF ----------
  async ospf() {
    const plan = {
      R1: ['1.1.1.1', ['192.168.1.0/24', '10.0.12.0/30']],
      R2: ['2.2.2.2', ['10.0.12.0/30', '10.0.23.0/30']],
      R3: ['3.3.3.3', ['10.0.23.0/30', '192.168.3.0/24']],
    };
    for (const [r, [id, nets]] of Object.entries(plan)) {
      const page = await open(r); const s = r === 'R1';
      await go(page, 'Routing', '#Routing:OSPF');
      await tab(page, 'Instances').click();
      if (s) await shot(page, 'ospf-1-instances', [side(page, 'Routing'), tab(page, 'Instances'), tool(page, 'New')]);
      await form(page, async () => {
        await setField(page, 'Name', 'ospf1');
        await setField(page, 'Router ID', id);
      }, s && 'ospf-2-instance-form', ['Name', 'Router ID']);
      await expectRows(page, ['ospf1']);
      await tab(page, 'Areas').click();
      await form(page, async () => {
        await setField(page, 'Name', 'backbone');
        await select(page, 'Instance', 'ospf1');
        await setField(page, 'Area ID', '0.0.0.0');
      }, s && 'ospf-3-area-form', ['Name', 'Instance', 'Area ID']);
      await expectRows(page, ['backbone']);
      await tab(page, 'Interface Templates').click();
      await form(page, async () => {
        await listSet(page, 'Networks', nets);
        await select(page, 'Area', 'backbone');
      }, s && 'ospf-4-template-form', ['Area', 'Networks']);
      await expectRows(page, ['backbone']);
    }
    console.log('R1 templates', JSON.stringify(await rest('R1', '/routing/ospf/interface-template')));
  },
  async ospfcheck() {
    await until('R1 learns 192.168.3.0/24 by OSPF', async () => (await routes('R1')).find(x => x['dst-address'] === '192.168.3.0/24' && x.ospf === 'true'));
    const page = await open('R2');
    await go(page, 'Routing', '#Routing:OSPF'); await tab(page, 'Neighbors').click();
    await expectRows(page, ['10.0.12.1', '10.0.23.2'], 60000);
    await shot(page, 'ospf-5-neighbors', [tab(page, 'Neighbors'), row(page, '10.0.12.1'), row(page, '10.0.23.2')]);
    const p1 = await open('R1');
    await go(p1, 'IP', '#IP:Routes');
    await expectRows(p1, ['192.168.3.0/24', '10.0.23.0/30']);
    await shot(p1, 'ospf-6-routes', [row(p1, '192.168.3.0/24'), row(p1, '10.0.23.0/30')]);
  },
  // ---------- Lab 4: BGP ----------
  async bgp() {
    const plan = {
      R1: ['65001', '1.1.1.1', [['to-R2', '10.0.12.2', '65002']]],
      R2: ['65002', '2.2.2.2', [['to-R1', '10.0.12.1', '65001'], ['to-R3', '10.0.23.2', '65003']]],
      R3: ['65003', '3.3.3.3', [['to-R2', '10.0.23.1', '65002']]],
    };
    for (const [r, [as, id, peers]] of Object.entries(plan)) {
      const page = await open(r); const s = r === 'R1';
      await go(page, 'Routing', '#Routing:BGP');
      await tab(page, 'Instances').click();
      if (s) await shot(page, 'bgp-1-instances', [side(page, 'Routing'), tab(page, 'Instances'), tool(page, 'New')]);
      await form(page, async () => {
        await setField(page, 'Name', 'bgp1');
        await setField(page, 'AS', as);
        await setField(page, 'Router ID', id);
      }, s && 'bgp-2-instance-form', ['Name', 'Router ID', 'AS']);
      await expectRows(page, ['bgp1']);
      await tab(page, 'Connections').click();
      for (const [i, [name, addr, ras]] of peers.entries()) {
        const sh = s && i === 0;
        await form(page, async () => {
          await setField(page, 'Name', name);
          await select(page, 'Instance', 'bgp1');
          await setField(page, 'Remote Address', addr);
          await setField(page, 'Remote AS', ras);
          if (sh) await shot(page, 'bgp-3-connection-form', ['Name', 'Instance', 'Remote Address', 'Remote AS'].map(l => fitem(page, l)), 700);
          await section(page, 'Extra');
          await checks(page, 'Output Redistribute', ['connected']);
          await fitem(page, 'Output Redistribute').scrollIntoViewIfNeeded();
        }, sh && 'bgp-4-redistribute', [section_hdr(page, 'Extra'), checkOpt(page, 'Output Redistribute', 'connected')], 700);
        await expectRows(page, [name]);
      }
    }
    console.log('R2 connections', JSON.stringify(await rest('R2', '/routing/bgp/connection')));
  },
  async bgpcheck() {
    await until('R1 learns 192.168.3.0/24 by BGP', async () => (await routes('R1')).find(x => x['dst-address'] === '192.168.3.0/24' && x.bgp === 'true'), 180000);
    const page = await open('R2');
    await go(page, 'Routing', '#Routing:BGP'); await tab(page, 'Sessions').click();
    await expectRows(page, ['10.0.12.1', '10.0.23.2'], 60000);
    await shot(page, 'bgp-5-sessions', [tab(page, 'Sessions'), page.locator('main table').first()]);
    const p1 = await open('R1');
    await go(p1, 'IP', '#IP:Routes');
    await expectRows(p1, ['192.168.3.0/24']);
    await shot(p1, 'bgp-6-routes', [row(p1, '192.168.3.0/24'), row(p1, '10.0.23.0/30')]);
  },
  // ---------- Lab 5: NAT ----------
  async natbefore() {
    const p3 = await open('R3');
    await go(p3, 'IP', '#IP:Routes');
    await expectRows(p3, ['10.0.12.0/30']);
    if (await row(p3, '192.168.1.0/24').count()) throw new Error('R3 should not know 192.168.1.0/24');
    await shot(p3, 'nat-1-r3-routes', [row(p3, '10.0.12.0/30')]);
  },
  async nat() {
    const page = await open('R1');
    await side(page, 'IP').click();
    await shot(page, 'nat-2-menu', [side(page, 'IP'), fly(page, '#IP:Firewall')], 640);
    await fly(page, '#IP:Firewall').click(); await sleep(800);
    await tab(page, 'NAT').click();
    await shot(page, 'nat-3-nat-tab', [tab(page, 'NAT'), tool(page, 'New')]);
    await form(page, async () => {
      await select(page, 'Chain', 'srcnat');
      await select(page, 'Out. Interface', 'ether3');
      await shot(page, 'nat-4-general', [fitem(page, 'Chain'), fitem(page, 'Out. Interface')], 700);
      await section(page, 'Action');
      await select(page, 'Action', 'masquerade');
      await fitem(page, 'Action').scrollIntoViewIfNeeded();
    }, 'nat-5-action', [section_hdr(page, 'Action'), fitem(page, 'Action')], 700);
    await expectRows(page, ['masquerade']);
    console.log('R1 nat', JSON.stringify(await rest('R1', '/ip/firewall/nat')));
  },
  async natafter() {
    const page = await open('R1');
    await go(page, 'IP', '#IP:Firewall'); await tab(page, 'NAT').click();
    await expectRows(page, ['masquerade']);
    await shot(page, 'nat-6-counters', [row(page, 'masquerade')]);
  },
  // ---------- Lab 6: port forwarding ----------
  async portfwd() {
    const page = await open('R1');
    await go(page, 'IP', '#IP:Firewall'); await tab(page, 'NAT').click();
    await shot(page, 'fwd-1-nat-tab', [tab(page, 'NAT'), row(page, 'masquerade'), tool(page, 'New')]);
    await form(page, async () => {
      await select(page, 'Chain', 'dstnat');
      await setField(page, 'Dst. Address', '10.0.12.1');
      await select(page, 'Protocol', 'tcp');
      await setField(page, 'Dst. Port', '8080');
      await select(page, 'In. Interface', 'ether3');
      await shot(page, 'fwd-2-general', ['Chain', 'Dst. Address', 'Protocol', 'Dst. Port', 'In. Interface'].map(l => fitem(page, l)), 700);
      await section(page, 'Action');
      await select(page, 'Action', 'dst-nat');
      await setField(page, 'To Addresses', '192.168.1.200');
      await setField(page, 'To Ports', '80');
      await fitem(page, 'To Ports').scrollIntoViewIfNeeded();
    }, 'fwd-3-action', [section_hdr(page, 'Action'), 'Action', 'To Addresses', 'To Ports'], 700);
    await expectRows(page, ['dst-nat']);
    console.log('R1 nat', JSON.stringify(await rest('R1', '/ip/firewall/nat')));
  },
  // ---------- Lab 7: firewall ----------
  async firewall() {
    const page = await open('R1');
    await go(page, 'IP', '#IP:Firewall');
    await tab(page, 'Filter Rules').click();
    await shot(page, 'fw-1-filter-tab', [side(page, 'IP'), tab(page, 'Filter Rules'), tool(page, 'New')]);
    // 1. replies to connections PC1 started
    await form(page, async () => {
      await setField(page, 'Comment', 'allow replies');
      await select(page, 'Chain', 'forward');
      await checks(page, 'Connection State', ['established', 'related']);
      await fitem(page, 'Connection State').scrollIntoViewIfNeeded();
      await shot(page, 'fw-2-rule1-general', [fitem(page, 'Comment'), fitem(page, 'Chain'), fitem(page, 'Connection State')], 700);
      await section(page, 'Action');
      await select(page, 'Action', 'accept');
      await fitem(page, 'Action').scrollIntoViewIfNeeded();
    }, 'fw-3-rule1-action', [section_hdr(page, 'Action'), 'Action'], 700);
    await expectRows(page, ['allow replies']);
    // 2. web server on PC1 is open to the outside
    await form(page, async () => {
      await setField(page, 'Comment', 'allow web to PC1');
      await select(page, 'Chain', 'forward');
      await setField(page, 'Dst. Address', '192.168.1.200');
      await select(page, 'Protocol', 'tcp');
      await setField(page, 'Dst. Port', '80');
      await select(page, 'In. Interface', 'ether3');
      await shot(page, 'fw-4-rule2-general', ['Comment', 'Chain', 'Dst. Address', 'Protocol', 'Dst. Port', 'In. Interface'].map(l => fitem(page, l)), 700);
      await section(page, 'Action');
      await select(page, 'Action', 'accept');
    });
    await expectRows(page, ['allow web to PC1']);
    // 3. everything else from outside
    await form(page, async () => {
      await setField(page, 'Comment', 'drop from outside');
      await select(page, 'Chain', 'forward');
      await select(page, 'In. Interface', 'ether3');
      await shot(page, 'fw-5-rule3-general', ['Comment', 'Chain', 'In. Interface'].map(l => fitem(page, l)), 700);
      await section(page, 'Action');
      await select(page, 'Action', 'drop');
      await fitem(page, 'Action').scrollIntoViewIfNeeded();
    }, 'fw-6-rule3-action', [section_hdr(page, 'Action'), 'Action'], 700);
    await expectRows(page, ['drop from outside']);
    await shot(page, 'fw-7-rules', [row(page, 'allow replies'), row(page, 'allow web to PC1'), row(page, 'drop from outside')]);
    console.log('R1 filter', JSON.stringify(await rest('R1', '/ip/firewall/filter')));
  },
  async fwafter() {
    const page = await open('R1');
    await go(page, 'IP', '#IP:Firewall'); await tab(page, 'Filter Rules').click();
    await expectRows(page, ['drop from outside']);
    await shot(page, 'fw-8-counters', [row(page, 'drop from outside')]);
  },
  // ---------- Lab 8: bandwidth ----------
  async queue() {
    const page = await open('R1');
    await side(page, 'Queues').click(); await sleep(800);
    await tab(page, 'Simple Queues').click();
    await shot(page, 'q-1-simple', [side(page, 'Queues'), tab(page, 'Simple Queues'), tool(page, 'New')]);
    await form(page, async () => {
      await setField(page, 'Name', 'pc1-limit');
      await listSet(page, 'Target', ['192.168.1.200']);
      await pairField(page, 'Max Limit', 0).fill('256k');
      await pairField(page, 'Max Limit', 1).fill('256k');
    }, 'q-2-form', ['Name', 'Target', 'Max Limit'], 600);
    await expectRows(page, ['pc1-limit']);
    console.log('R1 queue', JSON.stringify(await rest('R1', '/queue/simple')));
  },
  async qafter() {
    const page = await open('R1');
    await side(page, 'Queues').click(); await sleep(800);
    await expectRows(page, ['pc1-limit']);
    await shot(page, 'q-3-list', [row(page, 'pc1-limit')]);
  },
  // ---------- Lab 9: DNS ----------
  async dns() {
    const page = await open('R1');
    await go(page, 'IP', '#IP:DNS');
    const fi = fitem(page, 'Allow Remote Requests');
    const cb = fi.locator('input[type=checkbox]').first();
    if (!(await cb.isChecked())) await fi.locator('label').first().click();
    if (!(await cb.isChecked())) throw new Error('Allow Remote Requests not ticked');
    await shot(page, 'dns-1-settings', [side(page, 'IP'), fi, button(page, 'Apply')], 700);
    await button(page, 'Apply').click(); await sleep(1500);
    if ((await rest('R1', '/ip/dns'))['allow-remote-requests'] !== 'true') throw new Error('DNS settings not applied');
    const st = page.locator('main').getByText('Static', { exact: true }).filter({ visible: true }).first();
    await shot(page, 'dns-2-static-link', [st]);
    await st.click(); await sleep(1000);
    await shot(page, 'dns-3-static', [tool(page, 'New')]);
    await form(page, async () => {
      await setField(page, 'Name', 'pc2.lab');
      await setField(page, 'Address', '192.168.3.200');
    }, 'dns-4-static-form', ['Name', 'Address'], 700);
    await expectRows(page, ['pc2.lab']);
    console.log('static', JSON.stringify(await rest('R1', '/ip/dns/static')));
    // DHCP tells PC1 to use R1 as its DNS server.
    await go(page, 'IP', '#IP:DHCP_Server'); await tab(page, 'Networks').click();
    await expectRows(page, ['192.168.1.0/24']);
    await shot(page, 'dns-5-networks', [tab(page, 'Networks'), row(page, '192.168.1.0/24')]);
    await row(page, '192.168.1.0/24').locator('td').nth(3).click();
    await button(page, 'OK').waitFor(); await sleep(600);
    await listSet(page, 'DNS Servers', ['192.168.1.1']);
    logPlus();
    await shot(page, 'dns-6-network-form', [fitem(page, 'DNS Servers'), button(page, 'OK')], 700);
    await button(page, 'OK').click(); await sleep(800);
    console.log('net', JSON.stringify(await rest('R1', '/ip/dhcp-server/network')));
  },
  // ---------- Lab 10: IPv6 ----------
  async ipv6() {
    const plan = {
      R1: [[['2001:db8:1::1/64', 'ether2'], ['2001:db8:12::1/64', 'ether3']], [['2001:db8:3::/64', '2001:db8:12::2']]],
      R2: [[['2001:db8:12::2/64', 'ether2'], ['2001:db8:23::1/64', 'ether3']], [['2001:db8:1::/64', '2001:db8:12::1'], ['2001:db8:3::/64', '2001:db8:23::2']]],
      R3: [[['2001:db8:23::2/64', 'ether2'], ['2001:db8:3::1/64', 'ether3']], [['2001:db8:1::/64', '2001:db8:23::1']]],
    };
    for (const [r, [addrs, rts]] of Object.entries(plan)) {
      const page = await open(r); const s = r === 'R1';
      await side(page, 'IPv6').click();
      if (s) await shot(page, 'v6-1-menu', [side(page, 'IPv6'), fly(page, '#IPv6:Addresses')], 640);
      await fly(page, '#IPv6:Addresses').click(); await sleep(800);
      if (s) await shot(page, 'v6-2-addresses', [tool(page, 'New')]);
      for (const [i, [a, ifc]] of addrs.entries()) {
        await form(page, async () => {
          await setField(page, 'Address', a);
          await select(page, 'Interface', ifc);
        }, s && i === 0 && 'v6-3-address-form', ['Address', 'Interface', 'Advertise'], 600);
        await expectRows(page, [a]);
      }
      if (s) await shot(page, 'v6-4-r1-addresses', addrs.map(([a]) => row(page, a)));
      await go(page, 'IPv6', '#IPv6:Routes');
      for (const [i, [dst, gw]] of rts.entries()) {
        await form(page, async () => {
          await setField(page, 'Dst. Address', dst);
          await setField(page, 'Gateway', gw);
        }, s && i === 0 && 'v6-5-route-form', ['Dst. Address', 'Gateway'], 600);
        await expectRows(page, [dst]);
      }
      if (s) await shot(page, 'v6-6-r1-routes', [row(page, '2001:db8:3::/64')]);
    }
  },
  // ---------- Lab 11: WireGuard ----------
  async vpn() {
    const peer = { R1: ['R3', '10.0.23.2', '10.99.0.2/32', '192.168.3.0/24', '10.99.0.1/24', '10.99.0.2'],
                   R3: ['R1', '10.0.12.1', '10.99.0.1/32', '192.168.1.0/24', '10.99.0.2/24', '10.99.0.1'] };
    // 1. a WireGuard interface on R1 and R3
    for (const r of ['R1', 'R3']) {
      const page = await open(r); const s = r === 'R1';
      await side(page, 'WireGuard').click(); await sleep(800);
      if (s) await shot(page, 'vpn-1-wireguard', [side(page, 'WireGuard'), tool(page, 'New')]);
      await form(page, async () => {
        await setField(page, 'Name', 'wg1');
        await setField(page, 'Listen Port', '13231');
      }, s && 'vpn-2-interface-form', ['Name', 'Listen Port'], 600);
      await expectRows(page, ['wg1']);
      if (s) {
        await row(page, 'wg1').locator('td').nth(3).click();
        await button(page, 'OK').waitFor(); await sleep(800);
        await shot(page, 'vpn-3-public-key', [fitem(page, 'Public Key')], 600);
        await button(page, 'Cancel').click(); await sleep(600);
      }
    }
    const key = {};
    for (const r of ['R1', 'R3']) key[r] = (await rest(r, '/interface/wireguard'))[0]['public-key'];
    // 2. each side knows the other one
    for (const r of ['R1', 'R3']) {
      const [other, ep, tun, lan, myaddr, gw] = peer[r];
      const page = await open(r); const s = r === 'R1';
      await side(page, 'WireGuard').click(); await sleep(800);
      await tab(page, 'Peers').click();
      if (s) await shot(page, 'vpn-4-peers', [tab(page, 'Peers'), tool(page, 'New')]);
      await form(page, async () => {
        await setField(page, 'Name', `to-${other}`);
        await select(page, 'Interface', 'wg1');
        await setField(page, 'Public Key', key[other]);
        await setField(page, 'Endpoint', ep);
        await setField(page, 'Endpoint Port', '13231');
        await listSet(page, 'Allowed Address', [tun, lan]);
      }, s && 'vpn-5-peer-form', ['Name', 'Interface', 'Public Key', 'Endpoint', 'Endpoint Port', 'Allowed Address'], 700);
      await expectRows(page, [`to-${other}`]);
      // 3. tunnel address
      await go(page, 'IP', '#IP:Addresses');
      await form(page, async () => {
        await setField(page, 'Address', myaddr);
        await select(page, 'Interface', 'wg1');
      }, s && 'vpn-6-address-form', ['Address', 'Interface']);
      await expectRows(page, [myaddr]);
      // 4. route to the other LAN through the tunnel
      await go(page, 'IP', '#IP:Routes');
      await form(page, async () => {
        await setField(page, 'Dst. Address', lan === '192.168.3.0/24' ? '192.168.3.0/24' : '192.168.1.0/24');
        await setField(page, 'Gateway', gw);
      }, s && 'vpn-7-route-form', ['Dst. Address', 'Gateway']);
      await expectRows(page, [lan]);
    }
    console.log('R1 peers', JSON.stringify(await rest('R1', '/interface/wireguard/peers')));
  },
  async vpnafter() {
    await until('handshake', async () => (await rest('R1', '/interface/wireguard/peers'))[0]['last-handshake']);
    const page = await open('R1');
    await side(page, 'WireGuard').click(); await sleep(800);
    await tab(page, 'Peers').click();
    await expectRows(page, ['to-R3']);
    await shot(page, 'vpn-8-handshake', [row(page, 'to-R3')]);
  },
};

try { await stages[stage](); } finally { await b.close(); }
