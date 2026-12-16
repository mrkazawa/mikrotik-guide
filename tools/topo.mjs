// Draws each lab's network as an inline SVG (it follows the site's light/dark
// colours) and writes it between <!-- topo --> and <!-- /topo --> in the page.
//   node tools/topo.mjs
import fs from 'node:fs';

const W = 92, H = 46;                       // node size
// kind: rt router, sw switch, hw physical router, box host, hub (small switch)
const LABS = {
  'lab1/remove-bridge.md': { w: 960, h: 190, nodes: {
      PC1: [60, 80, 'box'], R1: [280, 80, 'rt'], R2: [480, 80, 'rt'], R3: [680, 80, 'rt'], PC2: [900, 80, 'box'] },
    links: [['PC1', 'R1', 'eth0', 'ether2', '192.168.1.0/24'], ['R1', 'R2', 'ether3', 'ether2', '10.0.12.0/30'],
      ['R2', 'R3', 'ether3', 'ether2', '10.0.23.0/30'], ['R3', 'PC2', 'ether3', 'eth0', '192.168.3.0/24']] },
  'labs/rip.md': { w: 960, h: 430, nodes: {
      PC1: [50, 80, 'box'], R1: [290, 80, 'rt'], R2: [670, 80, 'rt'], PC2: [910, 80, 'box'],
      R3: [480, 290, 'rt'], PC3: [480, 395, 'box'] },
    links: [['PC1', 'R1', 'eth0', 'ether2', '192.168.1.0/24'], ['R2', 'PC2', 'ether2', 'eth0', '192.168.2.0/24'],
      ['R3', 'PC3', 'ether2', 'eth0', '192.168.3.0/24', 'side'],
      ['R1', 'R2', 'ether3', 'ether3', '10.0.12.0/30'], ['R1', 'R3', 'ether4', 'ether3', '10.0.13.0/30'],
      ['R2', 'R3', 'ether4', 'ether4', '10.0.23.0/30']] },
  'labs/ospf.md': { w: 960, h: 420, nodes: {
      PC1: [70, 80, 'box'], R1: [280, 80, 'rt'], R2: [680, 80, 'rt'],
      R4: [280, 330, 'rt'], R3: [680, 330, 'rt'], PC2: [890, 330, 'box'] },
    links: [['PC1', 'R1', 'eth0', 'ether2', '192.168.1.0/24'], ['R3', 'PC2', 'ether2', 'eth0', '192.168.3.0/24'],
      ['R1', 'R2', 'ether3', 'ether2', '10.0.12.0/30'], ['R2', 'R3', 'ether3', 'ether3', '10.0.23.0/30'],
      ['R4', 'R3', 'ether3', 'ether4', '10.0.34.0/30'], ['R1', 'R4', 'ether4', 'ether2', '10.0.14.0/30']] },
  'labs/dijkstra.md': { w: 1000, h: 460, nodes: {
      PC1: [60, 225, 'box'], R1: [220, 225, 'rt'], R2: [440, 80, 'rt'], R3: [440, 370, 'rt'],
      R4: [700, 80, 'rt'], R5: [860, 225, 'rt'], PC2: [860, 400, 'box'] },
    links: [['PC1', 'R1'], ['R5', 'PC2'],
      ['R1', 'R2', '', '', '', 'cost', 10], ['R1', 'R3', '', '', '', 'cost', 30], ['R2', 'R3', '', '', '', 'cost', 10],
      ['R2', 'R4', '', '', '', 'cost', 40], ['R3', 'R4', '', '', '', 'cost', 10], ['R3', 'R5', '', '', '', 'cost', 50],
      ['R4', 'R5', '', '', '', 'cost', 10]] },
  'labs/bgp.md': { w: 1000, h: 430, zones: [[175, 140, 140, 120, 'AS65001'], [370, 140, 140, 120, 'AS65002'],
      [630, 20, 140, 120, 'AS65003'], [630, 260, 340, 150, 'AS65004']], zoneRight: ['AS65004'], nodes: {
      PC1: [55, 200, 'box'], R1: [245, 200, 'rt'], R2: [440, 200, 'rt'], R3: [700, 80, 'rt'],
      R4: [700, 320, 'rt'], SERVER: [890, 320, 'box'] },
    links: [['PC1', 'R1', 'eth0', 'ether2', '192.168.1.0/24', 'below'], ['R1', 'R2', 'ether3', 'ether2', '10.0.12.0/30', 'below'],
      ['R2', 'R3', 'ether3', 'ether2', '10.0.23.0/30'], ['R2', 'R4', 'ether4', 'ether2', '10.0.24.0/30'],
      ['R3', 'R4', 'ether3', 'ether3', '10.0.34.0/30', 'side'], ['R4', 'SERVER', 'ether4', 'eth0', '203.0.113.0/24', 'below']] },
  'labs/stp.md': { w: 960, h: 450, nodes: {
      PC1: [200, 70, 'box'], SW1: [480, 70, 'sw'], SW2: [250, 225, 'sw'], SW3: [710, 225, 'sw'],
      SW4: [480, 380, 'sw'], PC2: [760, 380, 'box'] },
    links: [['PC1', 'SW1', 'eth0', 'ether2'], ['SW4', 'PC2', 'ether2', 'eth0'],
      ['SW1', 'SW2', 'ether3', 'ether2'], ['SW1', 'SW3', 'ether4', 'ether2'],
      ['SW2', 'SW4', 'ether3', 'ether3'], ['SW3', 'SW4', 'ether3', 'ether4']],
    notes: [[200, 115, 'PC1 192.168.100.10'], [760, 425, 'PC2 192.168.100.20']] },
  'labs/nat.md': { w: 980, h: 330, zones: [[20, 20, 490, 290, 'Home'], [560, 20, 400, 290, 'Internet']], nodes: {
      PC1: [80, 90, 'box'], PC2: [80, 250, 'box'], SWITCH: [220, 170, 'hub'], HOME: [400, 170, 'rt'],
      ISP: [650, 170, 'rt'], WEB: [870, 170, 'box'] },
    links: [['PC1', 'SWITCH'], ['PC2', 'SWITCH'], ['SWITCH', 'HOME', '', 'ether2', '192.168.1.0/24', 'below'],
      ['HOME', 'ISP', 'ether3', 'ether2', '100.64.0.0/30', 'below'], ['ISP', 'WEB', 'ether3', 'eth0', '203.0.113.0/24', 'below']],
    notes: [[870, 215, '203.0.113.10']] },
  'labs/port-forwarding.md': { w: 980, h: 280, zones: [[20, 20, 440, 240, 'Office'], [510, 20, 450, 240, 'Internet']], nodes: {
      SERVER: [100, 140, 'box'], OFFICE: [350, 140, 'rt'], ISP: [620, 140, 'rt'], LAPTOP: [860, 140, 'box'] },
    links: [['SERVER', 'OFFICE', 'eth0', 'ether2', '192.168.1.0/24', 'below'], ['OFFICE', 'ISP', 'ether3', 'ether2', '100.64.0.0/30', 'below'],
      ['ISP', 'LAPTOP', 'ether3', 'eth0', '203.0.113.0/24', 'below']],
    notes: [[100, 185, '192.168.1.10'], [860, 185, '203.0.113.50']] },
  'labs/failover.md': { w: 1000, h: 440, zones: [[20, 20, 340, 400, 'Office'], [400, 20, 580, 400, 'Internet']], nodes: {
      PC1: [80, 220, 'box'], OFFICE: [260, 220, 'rt'], ISP1: [520, 90, 'rt'], ISP2: [520, 350, 'rt'],
      SWITCH: [740, 220, 'hub'], SERVER: [920, 220, 'box'] },
    links: [['PC1', 'OFFICE', 'eth0', 'ether2'], ['OFFICE', 'ISP1', 'ether3', 'ether2', '100.64.1.0/30'],
      ['OFFICE', 'ISP2', 'ether4', 'ether2', '100.64.2.0/30'], ['ISP1', 'SWITCH', 'ether3', ''], ['ISP2', 'SWITCH', 'ether3', ''],
      ['SWITCH', 'SERVER', '', 'eth0', '203.0.113.0/24', 'below']],
    notes: [[920, 186, '203.0.113.10']] },
  'labs/firewall.md': { w: 1000, h: 450, zones: [[20, 100, 270, 200, 'LAN'], [330, 290, 260, 150, 'DMZ'], [620, 100, 360, 200, 'Internet']], nodes: {
      PC1: [100, 200, 'box'], FW: [460, 200, 'rt'], SERVER: [460, 380, 'box'], ISP: [700, 200, 'rt'], LAPTOP: [890, 200, 'box'] },
    links: [['PC1', 'FW', 'eth0', 'ether2', '192.168.1.0/24', 'below'], ['FW', 'SERVER', 'ether3', 'eth0', '172.16.0.0/24', 'side'],
      ['FW', 'ISP', 'ether4', 'ether2', '100.64.0.0/30', 'below'], ['ISP', 'LAPTOP', 'ether3', 'eth0', '203.0.113.0/24', 'below']],
    notes: [[600, 395, '172.16.0.10'], [890, 166, '203.0.113.50']] },
  'labs/bandwidth.md': { w: 900, h: 330, nodes: {
      PC1: [70, 90, 'box'], PC2: [70, 250, 'box'], SWITCH: [220, 170, 'hub'], R1: [440, 170, 'rt'], SERVER: [760, 170, 'box'] },
    links: [['PC1', 'SWITCH'], ['PC2', 'SWITCH'], ['SWITCH', 'R1', '', 'ether2', '192.168.1.0/24', 'below'],
      ['R1', 'SERVER', 'ether3', 'eth0', '10.10.10.0/24', 'below']],
    notes: [[70, 135, '192.168.1.11'], [70, 295, '192.168.1.12'], [760, 215, '10.10.10.10']] },
  'labs/dns.md': { w: 960, h: 330, zones: [[560, 20, 380, 290, 'Internet']], nodes: {
      PC1: [70, 90, 'box'], PC2: [70, 250, 'box'], SWITCH: [210, 170, 'hub'], R1: [410, 170, 'rt'],
      SWITCH2: [650, 170, 'hub'], DNS: [840, 90, 'box'], WEB: [840, 250, 'box'] },
    links: [['PC1', 'SWITCH'], ['PC2', 'SWITCH'], ['SWITCH', 'R1', '', 'ether2', '192.168.1.0/24', 'below'],
      ['R1', 'SWITCH2', 'ether3', '', '203.0.113.0/24', 'below'], ['SWITCH2', 'DNS'], ['SWITCH2', 'WEB']],
    notes: [[840, 135, '203.0.113.53'], [840, 295, '203.0.113.10']] },
  'labs/ipv6.md': { w: 1000, h: 380, nodes: {
      PC1: [70, 70, 'box'], PC2: [70, 310, 'box'], R1: [370, 190, 'rt'], R2: [600, 190, 'rt'], SERVER: [880, 190, 'box'] },
    links: [['PC1', 'R1', 'eth0', 'ether2', '2001:db8:1::/64'], ['PC2', 'R1', 'eth0', 'ether3', '2001:db8:2::/64'],
      ['R1', 'R2', 'ether4', 'ether2', '2001:db8:12::/64', 'below'], ['R2', 'SERVER', 'ether3', 'eth0', '2001:db8:100::/64', 'below']],
    notes: [[880, 156, '2001:db8:100::10']] },
  'labs/vpn.md': { w: 1000, h: 300, nodes: {
      PC1: [60, 190, 'box'], BRANCH1: [260, 190, 'rt'], ISP: [500, 190, 'rt'], BRANCH2: [740, 190, 'rt'], PC2: [940, 190, 'box'] },
    links: [['PC1', 'BRANCH1', 'eth0', 'ether2', '192.168.1.0/24', 'below'], ['BRANCH1', 'ISP', 'ether3', 'ether2', '100.64.1.0/30', 'below'],
      ['ISP', 'BRANCH2', 'ether3', 'ether3', '100.64.2.0/30', 'below'], ['BRANCH2', 'PC2', 'ether2', 'eth0', '192.168.2.0/24', 'below'],
      ['BRANCH1', 'BRANCH2', '', '', 'WireGuard tunnel 10.99.0.0/24', 'tunnel']] },
  'labs/physical.md': { w: 1275, h: 470, zones: [[15, 95, 530, 260, 'On your desk (physical)'], [590, 20, 670, 430, 'PC running Docker']], nodes: {
      CLIENT: [60, 225, 'box'], HW1: [270, 225, 'hw'], HW2: [470, 225, 'hw'], R1: [670, 225, 'rt'],
      R2: [845, 85, 'rt'], R3: [845, 365, 'rt'], R4: [1020, 225, 'rt'], SERVER: [1205, 225, 'box'] },
    links: [['CLIENT', 'HW1', 'eth', 'ether3', '192.168.10.0/24', 'below'], ['HW1', 'HW2', 'ether2', 'ether2', '10.1.12.0/30', 'below'],
      ['HW2', 'R1', 'ether1', '', 'WireGuard 10.255.0.0/30', 'tunnel'],
      ['R1', 'R2', 'ether2', 'ether2', '10.0.12.0/30'], ['R1', 'R3', 'ether3', 'ether2', '10.0.13.0/30'],
      ['R2', 'R4', 'ether3', 'ether2', '10.0.24.0/30'], ['R3', 'R4', 'ether3', 'ether3', '10.0.34.0/30'],
      ['R4', 'SERVER', 'ether4', 'eth0', '172.16.0.0/24', 'below']],
    notes: [[1205, 186, '172.16.0.10'], [560, 300, 'lab network'], [560, 318, '(cable or switch)']] },
};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const FS = { port: [14, .56], net: [16, .6], "zone-t": [14, .6], cost: [22, .62], "hub-t": [13, .56] };
const textW = (s, cls) => { const [fs, k] = FS[cls] || [17, .62]; return [...String(s)].reduce((a, c) => a + (/[.:/ ()]/.test(c) ? .3 : /[0-9a-z]/.test(c) ? .56 : .68), 0) * fs * k / .58; };
function svg(spec, file) {
  const out = [], N = spec.nodes, boxes = [];
  const t = (x, y, s, cls, anchor = 'middle') => {
    const fs = (FS[cls] || [17])[0], w = textW(s, cls);
    const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
    if (!/-t$/.test(cls) || cls === 'zone-t') boxes.push([x0, y - fs * .75, x0 + w, y + fs * .2, `${cls} "${s}"`]);
    out.push(`<text class="${cls}" x="${x.toFixed(0)}" y="${y.toFixed(0)}" text-anchor="${anchor}">${esc(s)}</text>`);
  };
  for (const [x, y, w, h, label] of spec.zones || []) {
    out.push(`<rect class="zone" x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/>`);
    if (spec.zoneRight?.includes(label)) t(x + w - 12, y + 22, label, 'zone-t', 'end'); else t(x + 12, y + 22, label, 'zone-t', 'start');
  }
  const desc = [];
  for (const [a, b, pa = '', pb = '', net = '', mode = '', cost] of spec.links) {
    const [x1, y1] = N[a], [x2, y2] = N[b];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    let nx = -uy, ny = ux; if (ny < 0 || (ny === 0 && nx < 0)) { nx = -nx; ny = -ny; }   // normal points down/right
    if (mode === 'tunnel') {
      const mx = (x1 + x2) / 2, my = Math.min(y1, y2) - (N[a][2] === 'hw' || N[b][2] === 'hw' ? 70 : 110);
      out.push(`<path class="tun" d="M${x1},${y1 - H / 2} Q${mx},${my} ${x2},${y2 - H / 2}"/>`);
      t(mx, (my + Math.min(y1, y2) - H / 2) / 2 - 8, net, 'net');
      if (pa) t(x1 + W / 2 + 6, y1 + 5, pa, 'port', 'start');
      desc.push(`${a} to ${b}: ${net}`);
      continue;
    }
    out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`);
    const end = k => Math.min(Math.abs((W / 2 + 10) / (ux || 1e-9)), Math.abs((H / 2 + 10) / (uy || 1e-9))) + k;
    const off = 13;
    const at = s => end(-6) + Math.abs(ux) * textW(s, "port") / 2 + Math.abs(uy) * 8;
    if (pa && N[a][2] !== "hub") t(x1 + ux * at(pa) - nx * off, y1 + uy * at(pa) - ny * off + 5, pa, "port");
    if (pb && N[b][2] !== "hub") t(x2 - ux * at(pb) - nx * off, y2 - uy * at(pb) - ny * off + 5, pb, "port");
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    if (mode === 'cost') { t(mx - nx * 2, my - ny * 2 + 7, cost, 'cost'); desc.push(`${a}-${b} cost ${cost}`); }
    else if (net) {
      if (mode === 'below') t(mx, my + 40, net, 'net');
      else if (mode === 'side') t(mx + 14, my + 6, net, 'net', 'start');
      else { const s = mode === 'out' ? -1 : 1, d = 8 + textW(net, 'net') / 2 * Math.abs(nx) + 8 * Math.abs(ny); t(mx + s * nx * d, my + s * ny * d + 5, net, 'net'); }
      desc.push(`${a} ${pa} to ${b} ${pb}: ${net}`);
    } else desc.push(`${a} to ${b}`);
  }
  for (const [name, [x, y, kind]] of Object.entries(N)) {
    const label = name === 'SWITCH2' ? 'SWITCH' : name;
    if (kind === 'hub') { out.push(`<rect class="hub" x="${x - 36}" y="${y - 15}" width="72" height="30" rx="5"/>`); t(x, y + 5, 'switch', 'hub-t'); continue; }
    boxes.push([x - W / 2, y - H / 2, x + W / 2, y + H / 2, `node ${name}`]);
    out.push(`<rect class="${kind}" x="${x - W / 2}" y="${y - H / 2}" width="${W}" height="${H}" rx="${kind === 'box' ? 6 : 10}"/>`);
    t(x, y + 6, label, kind === 'box' ? 'box-t' : `${kind}-t`);
  }
  for (const [x, y, s] of spec.notes || []) t(x, y, s, 'port');
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const [a, b] = [boxes[i], boxes[j]];
    if (a[4].startsWith('node') && b[4].startsWith('node')) continue;
    if (a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1) console.log(`  overlap in ${file}: ${a[4]} / ${b[4]}`);
  }
  return `<div class="topo">\n<svg viewBox="0 0 ${spec.w} ${spec.h}" role="img" aria-label="${esc(desc.join('; '))}">\n${out.join('\n')}\n</svg>\n</div>`;
}

for (const [file, spec] of Object.entries(LABS)) {
  const path = new URL(`../docs/${file}`, import.meta.url);
  if (!fs.existsSync(path)) { console.log('skip (no page yet)', file); continue; }
  const md = fs.readFileSync(path, 'utf8');
  if (!/<!-- topo -->[\s\S]*?<!-- \/topo -->/.test(md)) { console.log('skip (no marker)', file); continue; }
  fs.writeFileSync(path, md.replace(/<!-- topo -->[\s\S]*?<!-- \/topo -->/, `<!-- topo -->\n${svg(spec, file)}\n<!-- /topo -->`));
  console.log('drew', file);
}
