// Replays every step of the guide in WebFig, in order, and takes the screenshots.
// Usage: ./run.sh guide.mjs <stage>   stages: start bridge ip dhcp routes
// Run the stages in order on a fresh lab. A failed step throws: the guide is wrong.
import { execFileSync } from 'node:child_process';
import { openBrowser, login, signIn, shot, side, fly, go, tab, tool, row, rowBox, allBox,
  field, setField, button, plusClicked } from './lib.mjs';

const stage = process.argv[2];
const b = await openBrowser();
const sess = {};
async function open(r) {
  if (!sess[r]) { sess[r] = await login(b, r); await signIn(sess[r].page); }
  return sess[r].page;
}
const expectRows = async (page, texts) => {
  for (const t of texts) await row(page, t).waitFor({ timeout: 15000 });
};
const gone = async (page, text) => row(page, text).waitFor({ state: 'detached', timeout: 15000 });

// Select one row, click Remove, wait until it is gone.
async function removeRow(page, text, name) {
  await rowBox(page, text).check();
  if (name) await shot(page, name, [rowBox(page, text), tool(page, 'Remove')]);
  await tool(page, 'Remove').click();
  await gone(page, text);
}

// Fill a New form: [label, value] pairs, then OK.
async function newItem(page, values, name, h) {
  await tool(page, 'New').click();
  await field(page, values[0][0]).waitFor();
  for (const [l, v] of values) await setField(page, l, v);
  if (plusClicked.size) console.log('  + fields:', [...plusClicked].join(', ')), plusClicked.clear();
  if (name) await shot(page, name, [...values.map(([l]) => field(page, l)), button(page, 'OK')], h);
  await button(page, 'OK').click();
  await page.locator('main table').first().waitFor();
}

const stages = {
  async start() {
    const { page } = await login(b, 'R1');
    await shot(page, 'start-login', [page.getByRole('button', { name: 'Login' })], 560);
    await page.getByRole('button', { name: 'Login' }).click();
    await page.locator('#id_WebFig').waitFor();
    await page.getByRole('button', { name: 'Apply Configuration' }).waitFor();  // Quick Set fully loaded
    await shot(page, 'start-advanced', [page.locator('#id_WebFig')]);
    await page.locator('#id_WebFig').click();
    await side(page, 'Interfaces').waitFor();
    await side(page, 'Interfaces').click();
    await expectRows(page, ['ether1', 'ether5']);
    await shot(page, 'start-interfaces', [row(page, 'ether1')], 520);
  },

  async bridge() {
    for (const r of ['R1', 'R2', 'R3']) {
      const page = await open(r);
      const s = r === 'R1';
      // 1. DHCP server on the bridge
      await side(page, 'IP').click();
      if (s) await shot(page, 'bridge-1-menu', [side(page, 'IP'), fly(page, '#IP:DHCP_Server')], 640);
      await fly(page, '#IP:DHCP_Server').click();
      await expectRows(page, ['defconf']);
      await removeRow(page, 'defconf', s && 'bridge-1-dhcp');
      // 2. its network
      await tab(page, 'Networks').click();
      await expectRows(page, ['192.168.88.0/24']);
      await removeRow(page, '192.168.88.0/24', s && 'bridge-2-network');
      // 3. its pool
      await go(page, 'IP', '#IP:Pool');
      await expectRows(page, ['default-dhcp']);
      await removeRow(page, 'default-dhcp', s && 'bridge-3-pool');
      // 4. the 192.168.88.1 address
      await go(page, 'IP', '#IP:Addresses');
      await expectRows(page, ['192.168.88.1/24', '172.31.0.15/24']);
      await removeRow(page, '192.168.88.1/24', s && 'bridge-4-address');
      // 5. bridge ports
      await side(page, 'Bridge').click();
      await tab(page, 'Ports').click();
      await expectRows(page, ['ether2', 'ether5']);
      await allBox(page).check();
      if (s) await shot(page, 'bridge-5-ports', [tab(page, 'Ports'), allBox(page), tool(page, 'Remove')]);
      await tool(page, 'Remove').click();
      await gone(page, 'ether2'); await gone(page, 'ether5');
      // 6. the bridge itself
      await tab(page, 'Bridge').click();
      await expectRows(page, ['defconf']);
      await removeRow(page, 'defconf', s && 'bridge-6-bridge');
      // check
      await side(page, 'Interfaces').click();
      await expectRows(page, ['ether1', 'ether2', 'ether3']);
      if (await row(page, 'Bridge').count()) throw new Error(`${r}: bridge still listed`);
      if (s) await shot(page, 'bridge-7-interfaces', [], 520);
    }
  },

  async ip() {
    const plan = {
      R1: [['192.168.1.1/24', 'ether2'], ['10.0.12.1/30', 'ether3']],
      R2: [['10.0.12.2/30', 'ether2'], ['10.0.23.1/30', 'ether3']],
      R3: [['10.0.23.2/30', 'ether2'], ['192.168.3.1/24', 'ether3']],
    };
    for (const [r, list] of Object.entries(plan)) {
      const page = await open(r);
      await go(page, 'IP', '#IP:Addresses');
      for (const [i, [addr, ifc]] of list.entries()) {
        const first = r === 'R1' && i === 0;
        if (first) await shot(page, 'ip-1-new', [tool(page, 'New')]);
        await newItem(page, [['Address', addr], ['Interface', ifc]], first && 'ip-2-form');
        await expectRows(page, [addr]);
      }
      if (r === 'R1') await shot(page, 'ip-3-r1', [row(page, '192.168.1.1/24'), row(page, '10.0.12.1/30')]);
    }
  },

  async ipcheck() {
    // R2 can now reach both neighbours.
    await ping(await open('R2'), '10.0.12.1', 'ip-4');
    await ping(await open("R2"), "10.0.23.2", null, true);
  },

  async dhcp() {
    const plan = { R1: ['pc1', '192.168.1', 'ether2'], R3: ['pc2', '192.168.3', 'ether3'] };
    for (const [r, [pc, net, ifc]] of Object.entries(plan)) {
      const page = await open(r);
      const s = r === 'R1';
      await go(page, 'IP', '#IP:Pool');
      if (s) await shot(page, 'dhcp-1-pool', [tool(page, 'New')]);
      await newItem(page, [['Name', `dhcp-${pc}`], ['Addresses', `${net}.100-${net}.200`]], s && 'dhcp-2-pool-form');
      await expectRows(page, [`dhcp-${pc}`]);
      await go(page, 'IP', '#IP:DHCP_Server');
      await tab(page, 'Networks').click();
      if (s) await shot(page, 'dhcp-3-networks', [tab(page, 'Networks'), tool(page, 'New')]);
      await newItem(page, [['Address', `${net}.0/24`], ['Gateway', `${net}.1`]], s && 'dhcp-4-network-form');
      await expectRows(page, [`${net}.0/24`]);
      await tab(page, 'DHCP').click();
      if (s) await shot(page, 'dhcp-5-servers', [tab(page, 'DHCP'), tool(page, 'New')]);
      await newItem(page, [['Name', `dhcp-${pc}`], ['Interface', ifc], ['Address Pool', `dhcp-${pc}`]], s && 'dhcp-6-server-form', 560);
      await expectRows(page, [`dhcp-${pc}`]);
      if (s) await shot(page, 'dhcp-7-server-list', [row(page, `dhcp-${pc}`)]);
    }
  },

  async leases() {
    for (const [r, net] of [['R1', '192.168.1.'], ['R3', '192.168.3.']]) {
      const page = await open(r);
      await go(page, 'IP', '#IP:DHCP_Server');
      await tab(page, 'Leases').click();
      await expectRows(page, [net]);
      if (r === 'R1') await shot(page, 'dhcp-8-leases', [tab(page, 'Leases'), row(page, net)]);
    }
  },

  async pings() {
    await ping(await open("R2"), "10.0.12.1", "ip-4");
    await ping(await open("R1"), "192.168.3.1", "routes-4");
  },

  async routes() {
    const plan = {
      R1: [['192.168.3.0/24', '10.0.12.2'], ['10.0.23.0/30', '10.0.12.2']],
      R2: [['192.168.1.0/24', '10.0.12.1'], ['192.168.3.0/24', '10.0.23.2']],
      R3: [['192.168.1.0/24', '10.0.23.1'], ['10.0.12.0/30', '10.0.23.1']],
    };
    for (const [r, list] of Object.entries(plan)) {
      const page = await open(r);
      await go(page, 'IP', '#IP:Routes');
      if (r === 'R1') await shot(page, 'routes-1-connected', [row(page, '192.168.1.0/24'), row(page, '10.0.12.0/30'), tool(page, 'New')]);
      for (const [i, [dst, gw]] of list.entries()) {
        await newItem(page, [['Dst. Address', dst], ['Gateway', gw]], r === 'R1' && i === 0 && 'routes-2-form');
        await expectRows(page, [dst]);
      }
      if (r === 'R1') await shot(page, 'routes-3-r1', list.map(([d]) => row(page, d)));
    }
    await ping(await open('R1'), '192.168.3.1', 'routes-4');
  },
};

// Tools > Ping: enter an address, Start, wait for replies, Stop.
async function ping(page, to, name, again = false) {
  if (!again) await go(page, "Tools", "#Tools:Ping");
  await setField(page, 'Ping To', to);
  if (name) await shot(page, `${name}-ping`, [side(page, 'Tools'), field(page, 'Ping To'), button(page, 'Start')]);
  await button(page, 'Start').click();
  await page.locator('main table tbody tr', { hasText: to }).nth(2).waitFor({ timeout: 20000 });
  const text = (await page.locator('main table tbody').allInnerTexts()).join('\n');
  if (/timeout|unreachable/i.test(text)) throw new Error(`ping ${to} failed:\n${text}`);
  const out = page.locator("main table tbody tr", { hasText: to });
  await page.waitForTimeout(2500);
  await out.last().scrollIntoViewIfNeeded();
  if (name) await shot(page, `${name}-ping-result`, [page.locator("main table").last(), button(page, "Stop")], 700);
  await button(page, "Stop").click();
  await button(page, "Start").waitFor();
}

try {
  await stages[stage]();
} finally {
  await b.close();
}
