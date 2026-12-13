# MikroTik Guide

A self-paced undergraduate networking lab for the RB951-2n, RouterOS 7.25.2, and WinBox 4.5. The eight chapters run in order from addressing through Wireshark.

## Build locally

```sh
python -m pip install -r requirements.txt
zensical build --clean --strict
zensical serve
```

Open the local URL printed by `zensical serve`. The static build is in `site/`.

## Deploy to GitHub Pages

The workflow builds the site on pushes to `main` and can also be run manually. Set the repository's GitHub Pages source to **GitHub Actions** before running the workflow. The deployment job reports the published URL.
