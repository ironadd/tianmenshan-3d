import * as T from 'three';
import { noise, seedRandom, smooth, clamp } from './height.js';
import { west, place, nearby } from './plan.js';
import { TAU } from './geometry.js';
const { sin, cos, abs, max, min, PI } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
export const archHeight = 131.5;
// Horizontal sections of the opening, measured from the sill to the vault.
// A gently offset centre, a steep east wall and a notched west wall keep
// the natural gate asymmetric from both sides.
export function aperture(y) {
  const profile = [
    [0, -24, 13],
    [8, -24, 18],
    [12, -23, 20],
    [16, -23.9, 21],
    [26, -26, 23],
    [35, -27, 25.5],
    [41, -28, 27],
    [48, -29.4, 27.6],
    [53, -28, 27.6],
    [60, -24, 26],
    [66, -23, 26.4],
    [74, -21, 25],
    [78, -21.4, 25.3],
    [83, -19, 24],
    [91, -17, 23],
    [98, -14, 19],
    [105, -15, 17],
    [109, -14, 16],
    [117, -12, 15],
    [121, -11, 14],
    [126, -10, 12.5],
    [129, -8, 10],
    [131.5, 3.5, 3.5],
  ];
  const v = clamp(y, 0, archHeight);
  let i = 1;
  while (i < profile.length - 1 && v > profile[i][0]) i++;
  const a = profile[i - 1],
    b = profile[i],
    u = (v - a[0]) / (b[0] - a[0]);
  return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
}
function texture(geo) {
  const { position: p, normal: n } = geo.attributes,
    tint = new Uint8Array(4 * p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const streak = noise(x * 0.192 + z * 0.081, y * 0.019);
    const grit = noise((x + z) * 0.37, y * 0.54);
    const forest = smooth(0.18, 0.65, n.getY(i) + 0.13 * streak + grit * 0.11);
    const chamber =
      (1 - smooth(28, 67, abs(x))) * (1 - smooth(20, 40, abs(z))) * (1 - smooth(124, 157, y));
    const shade = clamp(
      0.81 +
        0.094 * streak +
        0.091 * grit +
        0.13 * noise((x - z) * 0.058, y * 0.039) +
        0.077 * noise(z * 0.031, y * 0.45) -
        0.39 * chamber +
        0.095 * n.getY(i),
      0.19,
      0.99,
    );
    tint[4 * i] = 255 * shade * (1 - 0.68 * forest);
    tint[4 * i + 1] = 252 * shade * (1 - 0.52 * forest);
    tint[4 * i + 2] = 249 * shade * (1 - 0.79 * forest);
    tint[4 * i + 3] = 255;
  }
  geo.setAttribute('color', new T.Uint8BufferAttribute(tint, 4, true));
}
function roof(x) {
  return (
    164 +
    49 * smooth(11, 119, abs(x)) +
    17 * sin(x * 0.052) +
    9 * cos(x * 0.096) +
    6.3 * noise(x / 17, 0) +
    1.37 * noise(x * 0.32, 3)
  );
}
export function portal(g, m, trees, obstacles, height) {
  const rand = seedRandom(77103);
  const mat = m.rock.clone();
  mat.color.set(0xe4e4e2);
  mat.vertexColors = true;
  const seam = m.edge.clone();
  seam.vertexColors = true;
  seam.color.set(0xbdc0c2);
  const count = 148;
  function point(side, back, u, t) {
    const y = archHeight * t;
    const notch =
      y > 0 && y < 131.49
        ? 0.66 * noise(side * 31, y * 0.47) + 0.42 * noise(y * 0.12, side * 5)
        : 0;
    const edge = aperture(y)[side > 0 ? 1 : 0] + notch;
    const p = side * (side > 0 ? 246 : 292);
    const x = lerp(edge, p, u);
    const ridge =
      sin(x * 0.082 + sin(0.017 * y)) * 0.83 +
      0.41 * noise(x * 0.062, y * 0.015) +
      0.18 * sin(x * 0.58 + y * 0.025);
    const cavity = clamp(u * 9.5);
    const wall = back
      ? 28 + min(abs(x) * 0.093, 8)
      : -(30 + max(0, abs(x) - 22) * (side > 0 ? 0.81 : 0.91));
    const detail =
      noise(x * 0.72, y * 0.76) * 0.62 +
      noise(x * 0.078, y * 0.15) * 1.92 +
      0.64 * sin(y * 0.88 + x * 0.071);
    const bed = noise(x * 0.41 + y * 0.01, y * 0.019) * 1.44 + 1.32 * noise(x * 0.31, y * 0.093);
    const z = wall + detail + ridge * (1 + 11 * cavity) + cavity * bed;
    return [x, y, z];
  }
  for (const side of [-1, 1]) {
    // The front and reverse walls terminate on the exact same loop of
    // vertices as the vaulted interior. The opening is an actual void.
    for (const back of [false, true]) {
      const before = side > 0 !== back;
      for (const [a, b, rows] of [
        [-1.87, 0, 61],
        [0, 1, count],
      ]) {
        g.sheet(
          mat,
          160,
          rows,
          (u, v) => point(side, back, before ? 1 - u : u, lerp(a, b, v)),
          14,
          8 * (b - a),
        );
      }
      g.sheet(
        mat,
        160,
        53,
        (u, v) => {
          const [x, y, z] = point(side, back, before ? 1 - u : u, 1);
          return [
            x,
            lerp(y, roof(x), v),
            z + v * (7 * noise(x * 0.034, v * 4) + 2 * noise(x * 0.15, v * 16)),
          ];
        },
        14,
        5,
      );
      // Clusters follow joint lines. Each spray is planted against a
      // sampled vertex, with lower crowns reaching back into the seam.
      for (let i = 0; i < 615; i++) {
        const U = rand(),
          V = -0.74 + 1.74 * rand();
        const root = point(side, back, U, V);
        if (noise(root[0] * 0.041, root[1] * 0.109) < 0.21) continue;
        for (let j = 0; j < 8; j++) {
          const u = clamp(Math.round(U * 160 + j - 3) / 160),
            v = Math.round((V + 0.009 * rand()) * count) / count;
          const [x, y, z] = point(side, back, u, v);
          if (abs(x) < 29 || y < height(x, z) - 3 || (nearby(x, z)?.d ?? 59) < 9) continue;
          const H = 0.92 + rand() * 2.18;
          trees.clump(
            x,
            y + 0.021 * H,
            z,
            H * 2.3,
            H * 0.75,
            H * 1.74,
            rand() < 0.38,
            0.72 + rand() * 0.25,
          );
          if (i % 21 === 0 && j === 3 && !back) trees.tree(x, y - 0.37, z, H * 2.65, true, 'rock');
        }
      }
    }
    g.sheet(
      seam,
      42,
      count,
      (u, v) => {
        const t = side < 0 ? 1 - u : u;
        const [x, y, z1] = point(side, false, 0, v),
          z2 = point(side, true, 0, v)[2];
        const s = sin(t * PI);
        const relief =
          s *
          (3.57 * noise(t * 4, y * 0.023) +
            1.45 * noise(t * 18, y * 0.44) +
            0.74 * sin(t * 73 + v * 37));
        return [x + side * relief * (1 - v ** 7), y, lerp(z1, z2, t)];
      },
      4,
      9,
    );
    g.sheet(
      mat,
      160,
      42,
      (u, v) => {
        const [x, , z] = point(side, false, u, 1),
          Z = point(side, true, u, 1)[2];
        const y = roof(x),
          t = side < 0 ? v : 1 - v;
        const relief = 7 * noise(x * 0.034, 4) + 2 * noise(x * 0.15, 16);
        return [x, y + sin(PI * t) * 8 * noise(x * 0.083, t * 2), lerp(z, Z, t) + relief];
      },
      15,
      6,
    );
    for (let i = 0; i < 371; i++) {
      const u = rand();
      const [x, , z] = point(side, false, u, 1);
      const y = roof(x),
        Z = point(side, true, u, 1)[2];
      const pos = lerp(z, Z, rand());
      trees.clump(x, y + 0.5, pos, 7 + rand() * 13, 4 + rand() * 6, 6 + rand() * 11, false);
    }
    g.flush('天门洞 · ' + (side === 1 ? '东' : '西') + '侧岩壁', texture);
  }
  // Separate cliff faces belong to the enclosing limestone peaks, each
  // rising from a skirt buried in the actual terrain.
  function peak(x, z, a, b, top, theta) {
    const r = rand() * 24 + 5,
      c = cos(theta),
      s = sin(theta),
      seed = rand() * 41;
    const y0 = min(height(x, z) - 31, top - 368);
    const N = 64,
      M = 79;
    function sample(u, v) {
      const t = u * TAU;
      const taper = 1 + 0.43 * (1 - v) ** 2 - 0.34 * smooth(0.76, 1, v);
      const radius =
        taper *
        (1 +
          0.094 * cos(3 * t + seed) +
          0.048 * sin(7 * t - 0.25 * seed) +
          0.063 * noise(5 * cos(t) + v, 5 * sin(t) + v * 2) +
          0.056 * cos(v * r) +
          0.021 * sin(v * 88 + t));
      const d = a * sin(t) * radius,
        e = b * cos(t) * radius;
      const X = x + c * d + s * e,
        Z = z - s * d + c * e;
      const y =
        lerp(y0, top, v) - v ** 8 * (11.5 + 8.8 * cos(4 * t) + 14 * noise(X * 0.074, Z * 0.054));
      return [X, !v ? min(y, height(X, Z) - 15) : y, Z];
    }
    g.sheet(mat, N, M, sample, a * 0.33, (top - y0) / 21);
    g.sheet(
      mat,
      N,
      14,
      (u, v) => {
        const [X, Y, Z] = sample(u, 1);
        return [lerp(X, x, v), lerp(Y, top + 6, v), lerp(Z, z, v)];
      },
      a * 0.33,
      3,
    );
    for (let i = 0; i < 194; i++) {
      const base = rand(),
        e = Math.floor(rand() * M) / M;
      const root = sample(base, e);
      if (noise(root[0] / 24, root[1] / 19) < 0.09) continue;
      for (let j = 0; j < 8; j++) {
        const [X, Y, Z] = sample((base + j * 0.009) % 1, clamp(e + rand() * 0.018));
        if (Y < height(X, Z) - 3) continue;
        const h = 1.14 + rand() * 3.2;
        trees.clump(
          X,
          Y + 0.14 * h,
          Z,
          h * 2.4,
          h * 0.91,
          h * 2.15,
          rand() < 0.23,
          0.61 + rand() * 0.43,
        );
        if (i % 31 === 1 && j === 3) trees.tree(X, Y - 0.28, Z, h * 1.64, true, 'rock');
      }
    }
    for (let i = 0; i < 124; i++) {
      const [X, Y, Z] = sample(Math.floor(rand() * N) / N, 1),
        t = rand();
      trees.clump(lerp(X, x, t), lerp(Y, top + 6, t) + 0.4, lerp(Z, z, t), 9, 5, 11);
    }
    obstacles.push([x - 0.9 * a, z - 0.9 * b, x + 0.9 * a, z + 0.9 * b, top + 12]);
  }
  for (const q of [
    [184, -151, 77, 87, 253, 0.28],
    [258, -188, 54, 91, 158, -0.67],
    [313, -144, 116, 82, 76, 0.26],
    [250, -68, 117, 99, 143, 0.18],
    [-211, -131, 94, 93, 221, 0.26],
    [-303, -187, 71, 109, 239, 0.07],
    [-360, -198, 63, 58, 198, -0.26],
    [-156, -103, 68, 87, 188, 0.42],
    [469, -493, 108, 122, -24, 0.37],
    [645, -267, 158, 112, 13, 0.29],
    [105, -105, 44, 82, 145, 0.12],
    [-98, -104, 44, 77, 132, -0.29],
    [144, -216, 63, 68, 66, 0.73],
    [98, -211, 41, 39, 32, -0.21],
    [-139, -222, 52, 61, 92, -0.73],
    [-108, -261, 47, 50, 9, -0.74],
    [167, -291, 54, 66, -47, -0.56],
    [-163, -319, 65, 51, -44, 0.11],
    [-1061, -908, 115, 147, -187, 0.39],
    [-1112, -1140, 109, 127, -309, 0.11],
  ])
    peak(...q);
  g.flush('门柱与两翼 · 石灰岩', texture);
  obstacles.push([-296, -32, -13, 40, 226], [13, -32, 257, 40, 226]);
  // Cliff side under the western gallery. Positive offset points into the
  // valley. A cut in the wall admits daylight below the suspension bridge.
  for (const [from, to] of [
    [0, west.stops.bridge],
    [west.stops.endBridge, west.stops.wood],
  ]) {
    const n = Math.ceil((to - from) / 3);
    function cliff(u, v) {
      const p = west.path[from + Math.round(u * (to - from))];
      const a = sin(p.s / 57) * 9 + noise(p.x / 40, p.z / 57) * 8;
      const d =
        -2.8 -
        (2.8 + 5.8 * noise(p.s * 0.057, v * 7) + 2 * sin(v * 19 + p.s * 0.019)) *
          smooth(0.01, 0.28, abs(v - 0.7));
      const y = -194 * (1 - v / 0.7) + max(0, v - 0.7) * a;
      return place(p, d, y);
    }
    g.sheet(mat, n, 109, (u, v) => cliff(1 - u, v), (to - from) / 21, 15);
    g.sheet(
      mat,
      n,
      13,
      (u, v) => {
        const p = west.path[from + Math.round(u * (to - from))];
        const edge = cliff(u, 1),
          a = place(p, -24, -8);
        return edge.map((k, i) => lerp(k, a[i], v));
      },
      (to - from) / 21,
      3,
    );
    for (let i = 0; i < n * 4; i++) {
      const u = rand(),
        v = i % 3 === 0 ? 1 : rand();
      const [x, y, z] = cliff(u, v);
      const h = 2 + rand() * 9;
      if ((nearby(x, z)?.d ?? 48) < 5 && Math.abs(y - (nearby(x, z)?.y ?? 0)) < 9) continue;
      trees.clump(x, y + 0.11 * h, z, h * 1.32, h * 0.41, h * 1.04, true);
      if (i % 101 === 0) trees.tree(x, y - 0.33, z, h, true, 'rock');
    }
    g.flush('西线 · 垂直岩壁', texture);
  }
}
