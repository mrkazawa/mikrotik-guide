# MikroTik Network Labs

Eleven WebFig labs on a PC1–R1–R2–R3–PC2 network: static routing, RIP, OSPF, BGP, NAT, port forwarding, firewall, bandwidth limits, DNS, IPv6 and WireGuard VPN.

- Guide: https://mrkazawa.github.io/mikrotik-guide/
- Lab image: `ghcr.io/mrkazawa/mikrotik-lab` (source in `lab/`). `-e LAB=n` starts the routers where lab `n` begins.

## Maintain

- Lab: `docker build -t mikrotik-lab lab` then `docker run -d --name mikrotik-lab --privileged -e LAB=1 -p 8081-8083:8081-8083 mikrotik-lab`.
- Screenshots and checks: `tools/shots/` replays every step in WebFig with Playwright, runs the PC commands, and fails on the first step that no longer works.
  - `tools/shots/all.sh`: Lab 1 (stages in `guide.mjs`).
  - `tools/shots/labs.sh [n ...]`: Labs 2–11 (stages in `labs.mjs`), each on a fresh container.
  - Copy `tools/shots/out/*.png` to `docs/img/`.
- Site: `pip install -r requirements.txt` then `zensical serve`.

Pushing to `main` publishes the site (gh-pages branch) and the lab image (GHCR).
