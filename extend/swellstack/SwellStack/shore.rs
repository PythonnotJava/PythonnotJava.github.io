// Copyright 2026 SwellStack contributors
// SPDX-License-Identifier: Apache-2.0
// Extracted from The Circle of Life. Standalone edition, see README.md.
// Units: XY and displacement use world units, cell positions and signed distance
// use grid cells (32 world units per cell). Positive Z points up. Time in seconds.

/// Approximate shore distances at grid vertices, row-major, (w+1) by (h+1).
/// wet[y*w+x] is true for water. The returned distance is clamped to ±6 cells.
pub fn distances(w: usize, h: usize, wet: &[bool]) -> Vec<f32> {
    assert!(w > 0 && h > 0 && wet.len() == w * h);
    let mut d = vec![6f32; w * h];
    for reverse in [false, true] {
        for n in 0..w * h {
            let i = if reverse { w * h - 1 - n } else { n };
            let (x, y) = ((i % w) as i32, (i / w) as i32);
            let step = if reverse { 1 } else { -1 };
            for (dx, dy, cost) in [
                (step, 0, 1.),
                (0, step, 1.),
                (-1, step, std::f32::consts::SQRT_2),
                (1, step, std::f32::consts::SQRT_2),
            ] {
                let (a, b) = ((x + dx) as usize, (y + dy) as usize);
                if a >= w || b >= h {
                    continue;
                }
                let j = b * w + a;
                let distance = if wet[i] != wet[j] {
                    cost * 0.5
                } else {
                    d[j] + cost
                };
                d[i] = d[i].min(distance);
            }
        }
    }
    for (v, w) in d.iter_mut().zip(wet.iter().copied()) {
        if w {
            *v = -*v;
        }
    }
    let mut vertices = Vec::with_capacity((w + 1) * (h + 1));
    for y in 0..=h {
        for x in 0..=w {
            let (a, b) = (x.saturating_sub(1), x.min(w - 1));
            let (c, e) = (y.saturating_sub(1) * w, y.min(h - 1) * w);
            vertices.push((d[c + a] + d[c + b] + d[e + a] + d[e + b]) * 0.25);
        }
    }
    vertices
}

#[test]
fn straight_beach() {
    let wet = [true, true, true, true, false, false, false, false].repeat(3);
    for row in distances(8, 3, &wet).chunks_exact(9) {
        assert_eq!(row[4], 0.);
        assert!(row.windows(2).all(|p| p[0] < p[1]));
    }
}
#[test]
fn uniform_water_land_and_island() {
    assert_eq!(distances(2, 2, &[true; 4]), vec![-6.; 9]);
    assert_eq!(distances(2, 2, &[false; 4]), vec![6.; 9]);
    let mut island = vec![true; 49];
    for y in 2..5 {
        for x in 2..5 {
            island[y * 7 + x] = false;
        }
    }
    let d = distances(7, 7, &island);
    assert!(d[3 * 8 + 3] > 0. && d[0] < 0.);
}
