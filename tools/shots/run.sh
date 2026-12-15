#!/bin/bash
# Usage: tools/shots/run.sh <script.mjs> [args]   (lab container must be running)
cd "$(dirname "$0")"
MSYS_NO_PATHCONV=1 docker run --rm --network container:mikrotik-lab -v "$(pwd -W 2>/dev/null || pwd):/work" -w /work \
  -e OUT=/work/out mcr.microsoft.com/playwright:v1.66.0-noble node "$@"
