# Copyright 2026 SwellStack contributors
# SPDX-License-Identifier: Apache-2.0
"""Reproduce nominal parameters. Excludes time-varying phase perturbations."""
from pathlib import Path
import math
import re

root = Path(__file__).resolve().parent
src = (root / "swellstack.wgsl").read_text(encoding="utf-8")
demo = (root / "demo.html").read_text(encoding="utf-8")
assert src in demo, "Embedded preview and standalone WGSL differ"
rho = float(re.search(r"WAVE_DENSITY: f32 = ([0-9.]+);", src)[1])
pattern = r"dot\(p,vec2f\(([-.\d]+),([-.\d]+)\)\)-([\d.]+)\*t"
bands = sorted((math.hypot(float(x),float(y)), float(omega))
               for x,y,omega in re.findall(pattern, src.split("let phi = vec4f(")[1].split("let power =")[0]))
assert len(bands) == 5 and rho > 0
print("band   wavelength/cells   period/s   speed/(cells/s)   omega^2/|k|")
for i,(k,w) in enumerate(bands):
    print(f"{i:4d} {math.tau/(rho*k):18.2f} {math.tau/(rho*w):10.2f} {w/k:17.2f} {w*w/k:13.3f}")
    assert abs(w*w/k - 2.54) < 0.01
assert abs(math.tau/(rho*bands[0][0])-50.74) < 0.01
assert abs(math.tau/(rho*bands[4][0])-7.27) < 0.01
print("OK: shader parameters and embedded preview agree")
