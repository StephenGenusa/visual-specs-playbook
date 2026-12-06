#!/usr/bin/env bash
# Rebuilds every example page and recaptures every screenshot in ../images/.
# Run from examples/:  bash tools/capture.sh
set -euo pipefail
cd "$(dirname "$0")/.."
node --no-warnings tools/build.mjs
shot() { python3 tools/screenshot.py "$@"; }
IMG=../images
HIDE_GAUGE="document.querySelector('.gauge').style.display='none'"

shot 04-before-after/pr-1.html  $IMG/before-after.png --hash flow --size 1200x860 --eval "scrollTo(0,0)"
# Step 50 of run-1 is a timeout; capture mid-animation at 2 steps/s.
shot 05-simulator/simulator.html $IMG/simulator.png --hash step=49 --size 1400x860 \
  --eval "document.getElementById('speed').value='2'; document.getElementById('fwd').click()" --wait 260
shot 06-replay/replay.html       $IMG/replay.png --hash record=514 --size 1440x860
shot 05-simulator/simulator.html $IMG/load-sim-layers.png --hash "seed=346&view=layers&step=64" --size 1400x860
for l in 1 2 3 4 5; do
  shot 08-overview/overview.html $IMG/overview-$l.png --selector "#l$l" --size 1400x900 --eval "$HIDE_GAUGE"
done
shot 09-game/game.html           $IMG/game.png --hash "rate=2&faulty=1&ff=45000&freeze=1&tip=queued" --size 1400x700
