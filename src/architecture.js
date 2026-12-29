import * as T from 'three';
import { sides } from './geometry.js';
import {
  transfer,
  stairs,
  stair,
  tunnel,
  belts,
  forest,
  west,
  road,
  place,
  positions,
  plaza,
} from './plan.js';
import { seedRandom } from './height.js';

const { sin, cos, abs, PI } = Math;
function plaque(g, m, name, x, y, z, w, h) {
  g.box(m.frame, x, y, z, w + 0.12, h + 0.11, 0.094);
  g.panel(m.lettering(name, 'plaque'), x, y, z + 0.049, w, h);
}
function roof(g, m, w, d, y, rise) {
  // Swept tiled eaves with raised corners, individual roll tiles and end caps.
  for (const side of sides) {
    const line = (u, v) => {
      const sweep = Math.pow(Math.abs(u * 2 - 1), 4);
      return [
        (u - 0.5) * w,
        y + rise * (1 - v) ** 1.55 + 0.31 * sweep * v ** 2,
        side * v * d * 0.5,
      ];
    };
    g.sheet(m.tile, 24, 7, (u, v) => line(side === 1 ? 1 - u : u, v), w, d * 0.5);
    const count = Math.round(w / 0.23);
    for (let i = 0; i <= count; i++) {
      const p = Array.from({ length: 6 }, (_, j) => line(i / count, j / 5));
      g.tube(i % 4 ? m.cap : m.tile, p, 0.051, 5);
    }
    g.tube(
      m.timber,
      Array.from({ length: 17 }, (_, i) => line(i / 16, 1)),
      0.106,
      7,
    );
    for (const x of sides)
      g.tube(
        m.cap,
        Array.from({ length: 8 }, (_, i) => line((x + 1) / 2, i / 7)),
        0.126,
      );
  }
  g.tube(
    m.cap,
    [
      [-w * 0.55, y + rise + 0.44, 0],
      [-w * 0.485, y + rise + 0.09, 0],
      [w * 0.485, y + rise + 0.09, 0],
      [w * 0.55, y + rise + 0.44, 0],
    ],
    0.155,
    9,
  );
}
function inn(g, m, name, w, d, H, lamps) {
  const W = w / 2,
    D = d / 2;
  for (const side of sides) {
    for (let j = 0; j <= 4; j++) {
      const x = (j / 4 - 0.5) * w;
      if (abs(x) < 1.9) continue;
      g.pillar(m.lacquer, x, H * 0.5, side * D, 0.15, 0.131, H);
      g.pillar(m.stoneRail, x, 0.19, side * D, 0.245, 0.203, 0.42);
      for (const dir of sides) {
        g.box(m.timber, x + dir * 0.24, H - 0.44, side * D, 0.82, 0.13, 0.15, dir * 0.72);
      }
    }
    g.box(m.timber, 0, H - 0.14, side * D, w + 0.8, 0.31, 0.29);
    g.box(m.timber, side * W, H - 0.14, 0, 0.28, 0.26, d + 0.65);
    g.box(m.timber, side * W, 0.55, 0, 0.43, 0.095, d - 0.3);
    g.box(m.lacquer, side * W, 0.24, 0, 0.24, 0.52, d - 0.4);
    g.box(m.timber, side * W, 1.04, 0, 0.14, 0.14, d);
    g.box(m.frame, side * W, H - 0.5, 0, 0.26, 0.39, d);
    for (let j = 0; j < d; j += 1.24)
      g.pillar(m.lacquer, side * W, 0.78, j - D, 0.049, 0.049, 0.52, 6);
    g.tube(
      m.iron,
      [
        [side * (W - 0.54), H - 0.1, D + 0.26],
        [side * (W - 0.54), H - 0.48, D + 0.26],
      ],
      0.022,
    );
    const x = side * (W - 0.54),
      z = D + 0.26;
    g.oval(lamps, x, H - 0.77, z, 0.246, 0.34, 0.246);
    for (const dir of sides) g.pillar(m.brass, x, H - 0.77 + 0.317 * dir, z, 0.144, 0.144, 0.071);
    g.pillar(m.lacquer, x, H - 1.23, z, 0.028, 0.068, 0.29);
  }
  if (w > 10) {
    for (const s of sides) {
      g.box(m.plaster, s * (W - 1), H * 0.46, 0, 2, H * 0.92, d);
      g.box(m.glass, s * (W - 1), 1.91, D + 0.05, 1.65, 1.4, 0.09);
      for (let i = 0; i < 6; i++) {
        g.box(m.frame, s * (W - 0.23 - 0.31 * i), 1.91, D + 0.12, 0.05, 1.52, 0.07);
      }
    }
  }
  roof(g, m, w + 1.84, d + 2.5, H + 0.03, 1.73);
  plaque(g, m, name, 0, H - 0.42, D + 0.22, Math.min(4.6, w * 0.49), 0.79);
}

function terrace(g, m, p, w, d, depth = 3) {
  g.at(p.x, p.y, p.z, 0, () => {
    g.box(m.base, 0, -depth / 2 - 0.18, 0, w, depth, d);
    for (let i = -5; i <= 5; i++)
      g.box(m.paving[(Math.abs(i) + 1) % 3], (i * w) / 11, -0.124, 0, w / 11 - 0.021, 0.19, d);
  });
}
function stationGate(g, m, lights) {
  terrace(g, m, { x: 19, y: plaza, z: -398 }, 180, 87, 25);
  g.at(0, plaza, -367.4, PI, () => {
    for (const x of [-11, -5, 5, 11]) {
      g.pillar(m.stoneRail, x, 4, 0, 0.48, 0.42, 8.2);
      g.box(m.base, x, 0.57, 0, 1.9, 1.22, 1.88);
      g.box(m.stoneRail, x, 1.28, 0, 1.52, 0.38, 1.53);
      g.box(m.lacquer, x, 6.55, 0, 1.2, 0.43, 1.57);
      g.box(m.brass, x, 6.93, 0, 1.36, 0.22, 1.74);
    }
    g.box(m.timber, 0, 6.64, 0, 23.1, 0.62, 1.03);
    g.box(m.lacquer, 0, 7.45, 0, 11.07, 1.2, 0.83);
    for (const x of sides) {
      g.at(8.66 * x, 0, 0, 0, () => roof(g, m, 6.9, 3.29, 7.04, 1.34));
      g.oval(lights, x * 4.16, 5.67, 0.48, 0.38, 0.54, 0.38);
      g.pillar(m.brass, x * 4.16, 6.21, 0.48, 0.082, 0.08, 0.4, 6);
    }
    roof(g, m, 12.36, 4.46, 8.2, 2.1);
    plaque(g, m, '天门山', 0, 7.39, 0.67, 4.41, 1.55);
  });
  // Inscribed stone to the west of the stairway.
  g.at(-12, plaza, -348, PI + 0.107, () => {
    g.box(m.base, 0, 0.17, 0, 5.6, 1.1, 4.55);
    g.box(m.weathered, 0, 5.56, 0, 3.15, 9.8, 2.83, 0.032);
    g.oval(m.weathered, 0, 10.42, 0.11, 1.53, 0.7, 1.17);
    g.panel(m.lettering('天门洞', 'stone', true), 0, 5.95, 1.46, 2.59, 7.42);
  });
  for (const side of sides) {
    for (let i = 0; i < 3; i++) {
      g.at(side * (9.1 + i * 2.17), plaza, -362, PI, () => {
        g.pillar(m.brass, 0, 2.6, 0, 0.087, 0.06, 5.2);
        g.pillar(m.lacquer, 0, 4.2, 0, 0.167, 0.167, 2.64);
        for (let k = 0; k < 7; k++)
          g.pillar(k % 2 ? m.brass : lights, 0, 2.97 + 0.37 * k, 0, 0.171, 0.171, 0.19);
        g.oval(m.brass, 0, 5.62, 0, 0.129, 0.28, 0.129);
      });
    }
  }
  for (const [x, z, name, w, d] of [
    [56, -389, '天门洞', 17, 10],
    [-31, -391, '登天台', 17, 11],
    [-61, -356, '望山亭', 11, 8],
  ]) {
    g.at(x, plaza, z, PI, () => inn(g, m, name, w, d, 4.56, lights));
  }
  g.flush('天门洞广场 · 牌楼与题刻');
}
function shrine(g, m, lights) {
  const summit = positions.cloud;
  terrace(g, m, summit, 23, 23, 19);
  g.at(summit.x, summit.y, summit.z, PI / 2, () => {
    for (let i = 0; i < 3; i++) {
      const y = 4.8 * i,
        w = 13.3 - i * 2;
      g.at(0, y, 0, 0, () => inn(g, m, i === 0 ? '云梦仙顶' : '天门山', w, w * 0.72, 4.2, lights));
    }
    g.pillar(m.brass, 0, 16.36, 0, 0.31, 0.027, 4);
  });
  g.flush('云梦仙顶 · 观景阁');
  const p = positions.temple;
  terrace(g, m, { ...p, z: p.z + 19 }, 125, 89, 14);
  for (const [dx, dz, w, d, h, name] of [
    [0, 0, 19, 9, 5, '天门山寺'],
    [-37, 17, 17, 13, 6, '钟楼'],
    [37, 17, 17, 13, 6, '鼓楼'],
    [0, 39, 37, 20, 8, '大雄宝殿'],
  ]) {
    g.at(p.x + dx, p.y, p.z + dz, PI, () => {
      inn(g, m, name, w, d, h, lights);
      if (dz) {
        g.box(m.lacquer, 0, h * 0.43, -d * 0.18, w - 0.31, h * 0.86, d * 0.44);
        roof(g, m, w * 0.86, d * 0.84, h + 2.12, 2.26);
        g.box(m.timber, 0, h + 0.58, 0, w * 0.76, 2.37, d * 0.71);
      }
    });
  }
  for (const side of sides) {
    g.box(m.plaster, p.x + side * 33, p.y + 1.45, p.z, 47, 3.2, 0.56);
    g.box(m.tile, p.x + side * 33, p.y + 3.14, p.z, 47, 0.33, 1.29);
  }
  g.flush('天门山寺 · 山门与殿宇');
}
export function architecture(g, m, lights) {
  const rand = seedRandom(899),
    steel = new T.MeshStandardMaterial({
      name: '拉丝钢',
      color: 0xa3b2bf,
      roughness: 0.34,
      metalness: 0.6,
    });
  const glass = new T.MeshStandardMaterial({
    name: '夹层玻璃',
    color: 0x75bac2,
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: 0.37,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const roadSurface = m.paving[1].clone();
  roadSurface.name = '公路混凝土';
  roadSurface.color.set(0xcac9bd);
  const face = m.paving[0].clone();
  face.name = '踏步 · 踢面';
  face.color.set(0x656260);
  const rim = m.paving[0].clone();
  rim.name = '踏步 · 收口';
  rim.color.set(0xe9ded0);
  const terra = m.base.clone();
  terra.name = '砌石护墙';
  terra.color.set(0xb7afa2);
  const lightMark = new T.MeshStandardMaterial({
    name: '道路中线',
    color: 0xd7b765,
    roughness: 0.9,
    side: T.DoubleSide,
  });
  const labels = {
    stairs: '上天梯',
    plaza: '洞前广场',
    tunnel: '天门洞',
    west: '西线栈道',
    forest: '山顶游道',
    belts: '穿山扶梯',
    road: '通天大道',
  };
  for (const { path, zone, at } of [transfer, stairs, tunnel, belts, forest, west, road]) {
    const lane = zone === 'road',
      riser = zone === 'stairs',
      lift = zone === 'belts',
      cliff = zone === 'west';
    const smoothSurface = lift || lane;
    const railing = lift || lane ? steel : cliff ? m.timber : m.stoneRail;
    const suspended = (p) => cliff && p.s >= at.bridge.s && p.s < at.endBridge.s;
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1],
        q = path[i],
        over = suspended(p);
      const mat = lane
        ? roadSurface
        : lift
          ? m.shade
          : p.glass
            ? glass
            : over
              ? m.timber
              : m.paving[Math.floor(4 * rand())];
      const level = smoothSurface || over ? 0 : p.y - q.y;
      const a = place(p, -p.w),
        b = place(p, p.w),
        c = place(q, q.w, level),
        d = place(q, -q.w, level);
      g.quad(mat, a, b, c, d, riser ? 0.8 * p.w : 2 * p.w, q.s - p.s);
      if (level) {
        g.quad(riser ? face : m.base, d, c, place(q, q.w), place(q, -q.w), q.w * 0.5, 0.18);
        if (riser) {
          const lip = (sign, h) => {
            const v = place(q, sign * q.w, h);
            v[2] -= 0.027;
            return v;
          };
          // Project the limestone nosing over the recessed vertical riser.
          g.quad(rim, lip(-1, -0.034), lip(1, -0.034), lip(1, 0), lip(-1, 0), q.w, 0.07);
          g.quad(rim, lip(-1, 0), lip(1, 0), place(q, q.w), place(q, -q.w), q.w, 0.04);
          g.quad(
            face,
            lip(1, -0.034),
            lip(-1, -0.034),
            place(q, -q.w, -0.034),
            place(q, q.w, -0.034),
            q.w,
            0.04,
          );
        }
      }
      const h = lane ? 6.4 : riser ? 2.49 : cliff ? 0.35 : 1.25;
      const down = (t) => [t[0], t[1] - h, t[2]];
      for (const [A, B] of [
        [a, d],
        [c, b],
      ]) {
        if (!lane || A[2] < -442)
          g.quad(lane ? terra : m.base, A, B, down(B), down(A), lane ? 0.37 : 1, lane ? 5.7 : 1);
      }
      if (!p.glass && (cliff || over || riser || lift)) {
        g.quad(m.base, down(a), down(d), down(c), down(b), 1, 1);
      }
      if (p.glass || over || lift || riser) {
        const width = lift ? 0.074 : p.glass ? 0.041 : 0.017;
        const advance = (x, y) => x.map((n, j) => n + width * (y[j] - n));
        const A = place(p, -p.w, 0.009),
          B = place(p, p.w, 0.009);
        g.quad(p.glass ? steel : m.iron, A, B, advance(B, c), advance(A, d));
      }
      if (lane) {
        if (i % 4 < 2)
          g.quad(
            lightMark,
            place(p, -0.063, 0.035),
            place(p, 0.063, 0.035),
            place(q, 0.063, 0.035),
            place(q, -0.063, 0.035),
          );
        if (i % 4 === 0)
          for (const side of sides) {
            const [x, y, z] = place(p, (p.w - 0.24) * side);
            g.at(x, y, z, p.angle, () => g.box(terra, 0, 0.33, 0, 2.08, 0.74, 0.38));
          }
      }
    }
    if (!lane) {
      const tracks = riser ? [-1, -0.67, -0.33, 0.33, 0.67, 1] : sides;
      for (const side of tracks) {
        let prev;
        for (let i = 0; i < path.length; i++) {
          const p = path[i],
            over = suspended(p),
            metal = lift || p.glass || (riser && abs(side) < 1);
          const offset = (k, h = 0) => place(k, (k.w - 0.104) * side, h);
          const spacing = p.glass ? 1.51 : riser ? 2.55 : over ? 2.1 : 3.22;
          if (prev && p.s - prev.s < spacing && i < path.length - 1) continue;
          const mat = metal ? steel : railing;
          g.tube(mat, [offset(p, -0.14), offset(p, 1.13)], metal ? 0.055 : 0.104, metal ? 6 : 5);
          if (riser && abs(side) === 1) {
            const [x, y, z] = offset(p, 1.18);
            g.box(m.stoneRail, x, y, z, 0.31, 0.18, 0.31);
            g.pillar(m.stoneRail, x, y + 0.14, z, 0.14, 0.102, 0.18, 7);
          }
          if (prev) {
            g.tube(mat, [offset(prev, 1.083), offset(p, 1.083)], metal ? 0.052 : 0.088, 6);
            if (p.glass || lift) {
              g.quad(glass, offset(p, 0.1), offset(prev, 0.1), offset(prev, 1.06), offset(p, 1.06));
            } else if (!metal) {
              g.tube(mat, [offset(prev, 0.52), offset(p, 0.52)], 0.054, 4);
              if (cliff && !over) {
                g.tube(mat, [offset(prev, 0.21), offset(p, 1.07)], 0.049, 4);
                g.tube(mat, [offset(prev, 1.07), offset(p, 0.21)], 0.049, 4);
              }
            }
            if (over) {
              const u = (q) =>
                5.5 + 23 * ((q.s - at.bridge.s) / (at.endBridge.s - at.bridge.s) - 0.5) ** 2;
              g.tube(m.iron, [offset(prev, u(prev)), offset(p, u(p))], 0.106, 6);
              g.tube(steel, [offset(p, 1), offset(p, u(p))], 0.034, 4);
            }
          }
          prev = p;
        }
      }
    }
    if (lift) {
      // Separate tunnel segments let natural light enter at the landings.
      for (let n = 0; n < 7; n++) {
        const start = n * 68;
        g.sheet(
          m.tile,
          20,
          58,
          (u, v, i, j) => {
            const p = path[start + j],
              angle = u * PI;
            return place(p, 2.25 * cos(angle), 1.24 + 2.3 * sin(angle));
          },
          4,
          27,
        );
        for (const s of sides) {
          const a = path[start],
            b = path[start + 58];
          g.quad(
            m.base,
            place(a, 2.25 * s, -0.24),
            place(b, 2.25 * s, -0.24),
            place(b, 2.25 * s, 1.38),
            place(a, 2.25 * s, 1.38),
          );
        }
        for (let i = 0; i <= 58; i += 4) {
          const p = path[start + i];
          g.tube(
            steel,
            Array.from({ length: 13 }, (_, k) =>
              place(p, 2.19 * cos((PI * k) / 12), 1.26 + 2.27 * sin((PI * k) / 12)),
            ),
            0.061,
            4,
          );
          if (i % 8 === 0) g.tube(lights, [place(p, -0.54, 3.32), place(p, 0.54, 3.32)], 0.074, 5);
        }
      }
    }
    if (cliff) {
      for (let i = 0; i < west.stops.wood; i += 6) {
        const p = path[i];
        if (suspended(p)) continue;
        g.tube(m.base, [place(p, -3.11, -3.9), place(p, 1.4, -0.28)], 0.14, 6);
        g.tube(m.base, [place(p, -3.08, -0.38), place(p, 1.53, -0.29)], 0.18, 6);
      }
      for (const p of [at.bridge, at.endBridge]) {
        for (const s of sides) {
          g.tube(steel, [place(p, s * 1.84, -3.7), place(p, s * 1.84, 12.5)], 0.35, 7);
        }
        g.tube(steel, [place(p, -2, 11.3), place(p, 2, 11.3)], 0.3, 7);
      }
    }
    if (riser)
      for (const p of Object.values(at)) {
        if (!p.id.startsWith('rest')) continue;
        const [x, y, z] = place(p, p.w + 0.3);
        g.at(x - 2.75, y, z + 2.3, PI, () => {
          g.box(m.base, 0, -2.2, 0, 6.7, 4.27, 6.9);
          for (let j = -2; j <= 2; j++) g.box(m.stoneRail, j * 1.34, 0.57, 3.3, 0.26, 1.3, 0.28);
          g.box(m.stoneRail, 0, 1.12, 3.3, 6.77, 0.18, 0.26);
          g.box(m.weathered, 0, 1.29, 0.62, 2.4, 2.84, 1.01);
          g.panel(m.lettering(p.label.slice(0, 2), 'stone'), 0, 1.58, 1.14, 1.95, 0.98);
        });
      }
    for (const p of Object.values(at)) {
      if ((lane && p.turn % 27 !== 0) || lift || riser || p.id === 'temple' || p.id === 'cloud')
        continue;
      const [x, y, z] = place(p, p.w + 0.16);
      g.at(x, y, z, p.angle - PI / 2 + 0.49, () => {
        g.pillar(m.frame, 0, 0.6, 0, 0.073, 0.065, 2.21);
        plaque(g, m, p.label, 0, 1.56, 0.131, p.label.length * 0.272, 0.39);
      });
    }
    g.flush(labels[zone] + ' · 路面');
  }
  stationGate(g, m, lights);
  shrine(g, m, lights);
}
