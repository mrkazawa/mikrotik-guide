# MikroTik Network Labs

Fifteen WebFig labs, each on its own network: static routing (a line), RIP (triangle), OSPF (square), Dijkstra (weighted mesh), BGP (four ASes), spanning tree (switch diamond), NAT, port forwarding, dual-ISP failover, firewall with DMZ, bandwidth limits, DNS, IPv6, WireGuard site-to-site, and a final lab where two physical MikroTik routers join the Docker routers over WireGuard.

- Guide: https://mrkazawa.github.io/mikrotik-guide/
- Lab image: `ghcr.io/mrkazawa/mikrotik-lab` (source in `lab/`). `-e LAB=n` builds lab `n`'s network.

## Lab image

- `lab/lab.sh` is the engine: CHR routers in QEMU, Linux bridges as cables, network namespaces as hosts. ether1 of every router is management only (WebFig on `localhost:8081`–`8085`), so no lab step can lock you out.
- `lab/labs/<n>.sh` describes one lab: `router` and `host` lines, and a `seed` function that sets the lab's starting state through the REST API. `lab/labs/hw.sh` is a stand-in for Lab 15's physical routers.
- Tools inside the container: `cable list|cut A B|fix A B`, `power off|on NAME`, and one shell per host (`pc1`, `server`, …).

## Maintain

- Lab: `docker build -t mikrotik-lab lab` then `docker run -d --name mikrotik-lab --privileged -e LAB=1 -p 8081-8085:8081-8085 mikrotik-lab`.
- Screenshots and checks: `tools/shots/` replays every step in WebFig with Playwright, runs the host commands, and fails on the first step that no longer works.
  - `tools/shots/all.sh`: Lab 1 (stages in `guide.mjs`).
  - `tools/shots/labs.sh [n ...]`: Labs 2–15 (stages in `labs.mjs`), each on a fresh container. Lab 15 also starts the `hw` stand-in.
  - Copy `tools/shots/out/*.png` to `docs/img/`.
- Diagrams: `node tools/topo.mjs` redraws the SVG between `<!-- topo -->` markers in each page.
- Site: `pip install -r requirements.txt` then `zensical serve`.

Pushing to `main` publishes the site (gh-pages branch) and the lab image (GHCR).
