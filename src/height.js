import { sections, nearby, plaza, stair, cable, west, road, rope } from './plan.js';
export const extent = 18432,
  tile = 128;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function smooth(a, b, x) {
  const v = clamp((x - a) / (b - a));
  return v * v * (3 - 2 * v);
}
export function seedRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const rand = seedRandom(372522);
const grain = Float32Array.from({ length: 65536 }, () => 2 * rand() - 1);
const sample = (i, j) => grain[(i & 255) + ((j & 255) << 8)];
export function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = smooth(i, i + 1, x),
    v = smooth(j, j + 1, z);
  return (
    (1 - v) * ((1 - u) * sample(i, j) + u * sample(i + 1, j)) +
    v * ((1 - u) * sample(i, j + 1) + u * sample(i + 1, j + 1))
  );
}
const mix = (a, b, u) => a + (b - a) * u;
const detailed = new Set();
const id = (i, j) => i + 512 * j;
for (const { path } of sections)
  for (const { x, z } of path) {
    for (const a of [-26, 26])
      for (const b of [-26, 26]) {
        detailed.add(id(Math.floor((x + a) / tile), Math.floor((z + b) / tile)));
      }
  }
export function level(i, j) {
  if (detailed.has(id(i, j))) return 2;
  const x = (i + 0.5) * tile,
    z = (j + 0.5) * tile,
    d = Math.max(Math.abs(x), Math.abs(z));
  if (Math.abs(x - cable.x) < 129 && Math.abs(z - cable.north) < 129) return 2;
  if (d < 690) return 4;
  if (x > -1370 && x < 540 && z > -2080 && z < 1250) return 8;
  return d < 3170 ? 16 : d < 6350 ? 32 : d < 10800 ? 64 : 128;
}
// Fit grades over the entire slope before cutting the narrow roadbed.
// The compact kernel blends neighbouring bends through their midpoint.
function hillside() {
  const W = 304,
    H = 382,
    values = new Float32Array(W * H),
    weight = new Float32Array(W * H);
  for (let k = 0; k < road.path.length; k += 5) {
    const { x, z, y } = road.path[k],
      a = (x + 1520) / 8,
      b = (z + 2920) / 8;
    for (let j = Math.floor(b - 35); j <= b + 35; j++)
      for (let i = Math.floor(a - 35); i <= a + 35; i++) {
        const d = ((i - a) ** 2 + (j - b) ** 2) / 35 ** 2;
        if (d > 1) continue;
        const idx = i + j * W,
          q = (1 - d) ** 3 / (0.031 + d);
        values[idx] += q * (y + 0.41 * (j - b) * 8);
        weight[idx] += q;
      }
  }
  for (let i = 0; i < values.length; i++) if (weight[i]) values[i] /= weight[i];
  return (x, z, h, r) => {
    const u = (x + 1520) / 8,
      v = (z + 2920) / 8,
      a = Math.floor(u),
      b = Math.floor(v);
    if (a < 0 || b < 0 || a >= W - 1 || b >= H - 1) return h;
    const k = b * W + a,
      get = (i) => mix(h, values[i] - 2.7 + r * 0.94, smooth(0.25, 18, weight[i]));
    return mix(mix(get(k), get(k + 1), u - a), mix(get(k + W), get(k + W + 1), u - a), v - b);
  };
}
const slope = hillside();
export function createHeight(data) {
  const dem = new Int16Array(data);
  if (dem.length !== 1537 ** 2) throw new Error('Unexpected terrain.bin length');
  function raw(x, z) {
    const a = clamp(768 + x / 24, 0, 1536),
      b = clamp(768 + z / 24, 0, 1536);
    const i = Math.min(1535, Math.floor(a)),
      j = Math.min(1535, Math.floor(b)),
      k = i + j * 1537;
    return (
      0.25 * mix(mix(dem[k], dem[k + 1], a - i), mix(dem[k + 1537], dem[k + 1538], a - i), b - j)
    );
  }

  function height(x, z) {
    let h = raw(x, z);
    if (Math.max(Math.abs(x), Math.abs(z)) > 3130) return h;
    const rough =
      noise(x * 0.06, z * 0.052) * 4.35 +
      noise(x * 0.21, z * 0.23) * 1.45 +
      noise(x * 0.008, z * 0.011) * 8;
    h = slope(x, z, h + rough, rough);
    // Broad limestone table and its deep northern approach.
    const width = Math.abs(x);
    const north = smooth(-510, -356, z) * (1 - smooth(-38, 80, z));
    const stepRise = plaza + (0 - plaza) * clamp((z - stair.start) / 317.455);
    h = mix(h, stepRise - 4 + rough * 0.27, north * (1 - smooth(17, 129, width)));
    if (width < 137 && z > -112 && z < 114) {
      const trough = (1 - smooth(38, 136, width)) * (1 - smooth(50, 113, Math.abs(z)));
      h = mix(h, Math.min(h, -1.05 + rough * 0.08), trough);
    }
    // Irregular shelves and weathered channels flank the stairway.
    if (width < 318 && z < -40 && z > -545) {
      const side =
        smooth(12, 39, width) *
        (1 - smooth(129, 304, width)) *
        smooth(-550, -405, z) *
        (1 - smooth(-117, -39, z));
      const coomb =
        noise(x / 71, z / 52) * 20 + noise(x / 18, z / 13) * 8 + noise(x / 6, z / 7) * 4;
      h = mix(h, stepRise + Math.max(0, width - 9) * 0.43 + coomb, side * 0.84);
    }
    // A broad bench at the cable's upper station and the head of the road.
    const flat =
      (1 - smooth(107, 206, Math.abs(x - 36))) * (1 - smooth(45, 188, Math.abs(z + 400)));
    h = mix(h, plaza - 0.56, flat);
    if (z < -435) {
      const plane =
        (1 - smooth(14, 58, Math.abs(x - cable.x))) *
        (1 - smooth(17, 38, Math.abs(z - cable.north)));
      h = mix(h, cable.lo - 1.6, plane);
      if (Math.abs(x - cable.x) < 24 && z > cable.north) {
        const line = rope(z - cable.north)[1] - 3.3;
        h = mix(h, Math.min(h, line), 1 - smooth(5, 22, Math.abs(x - cable.x)));
      }
    }
    // Feather the eastern hillside into the ropeway valley. Reach the
    // upper terminal gradually so the cable does not expose a DEM edge.
    if (x > 21 && x < 337 && z < -449 && z > -1290) {
      const grade = rope(z - cable.north)[1] - 67 + (129 - x) * 0.49 + rough * 1.67;
      const w =
        smooth(21, 133, x) *
        (1 - smooth(148, 337, x)) *
        smooth(-1290, -983, z) *
        (1 - smooth(-601, -449, z));
      h = mix(h, grade, w);
    }
    const p = nearby(x, z);
    if (p) {
      const { d, y, zone, w } = p;
      const balcony = zone === 'west' && p.s < west.at.wood.s;
      if (balcony) {
        const crossing = p.s > west.at.bridge.s - 3 && p.s < west.at.endBridge.s + 3;
        const gap = crossing
          ? smooth(west.at.bridge.s - 3, west.at.bridge.s + 17, p.s) *
            (1 - smooth(west.at.endBridge.s - 17, west.at.endBridge.s + 3, p.s))
          : 0;
        const rim = y - 3 - smooth(-14, 8, p.lateral) * 105 + rough;
        const ht = mix(rim, y - 212 + rough, gap);
        h = mix(ht, h, smooth(12, 49, d));
      } else if (zone === 'road') {
        // A road bench has a retaining wall at the outer lip. The
        // adjacent turn's lower terrain must stay clear of its parapet.
        const ht = y - 1.12 + rough * 0.045;
        h = mix(ht, h, smooth(5.8, 17, d));
      } else {
        const ht = y - (zone === 'belts' ? 2.33 : zone === 'stairs' ? 1.83 : 0.86);
        const edge = zone === 'stairs' ? 10.4 : w + 3.1;
        h = mix(ht, h, smooth(edge, 43, d));
      }
    }
    return h;
  }
  return { height, raw };
}
export function walkwayHeight(x, z) {
  const p = nearby(x, z);
  return p && p.d <= p.w + 0.05 ? p.y : null;
}
