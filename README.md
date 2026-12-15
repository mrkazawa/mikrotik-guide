# MikroTik Routing Lab

Step-by-step WebFig tutorial: PC1–R1–R2–R3–PC2 with IP addresses, DHCP and static routes.

- Guide: https://mrkazawa.github.io/mikrotik-guide/
- Lab image: `ghcr.io/mrkazawa/mikrotik-lab` (source in `lab/`)

## Maintain

- Lab: `docker build -t mikrotik-lab lab` then `docker run -d --name mikrotik-lab --privileged -p 8081-8083:8081-8083 mikrotik-lab`.
- Screenshots: `tools/shots/` replays every step of the guide in WebFig with Playwright and saves the images.
  On a fresh lab run `./run.sh guide.mjs <stage>` for `start bridge ip ipcheck dhcp`, then `dhclient -v eth0` on PC1 and PC2,
  then `leases routes`. A step that no longer works fails the run. Copy `tools/shots/out/*.png` to `docs/img/`.
- Site: `pip install -r requirements.txt` then `zensical serve`.

Pushing to `main` publishes the site (gh-pages branch) and the lab image (GHCR).
