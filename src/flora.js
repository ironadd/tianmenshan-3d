import { canopy as crown, crownMaterial } from './canopy.js';
import * as T from 'three';
import { noise, seedRandom } from './height.js';
import { levelAt } from './terrain.js';
import {
  nearby,
  place,
  stairs,
  tunnel,
  west,
  forest,
  road,
  cable,
  sections,
  transfer,
} from './plan.js';
import { TAU } from './geometry.js';

// Generate dense clusters of leaves. No photograph is embedded in the canopy.
function leafMap(sprig = false) {
  if (typeof document === 'undefined') return null;
  const image = document.createElement('canvas');
  image.width = image.height = 512;
  const ctx = image.getContext('2d'),
    rand = seedRandom(sprig ? 136 : 261);
  const fans = sprig ? 41 : 96;
  for (let i = 0; i < fans; i++) {
    const a = i * 2.39996,
      r = Math.sqrt(rand());
    const u = 251 + 190 * r * Math.cos(a),
      v = 246 + 173 * r * Math.sin(a);
    const t = i / fans;
    if (i < 25) {
      ctx.beginPath();
      ctx.moveTo(256, 480);
      ctx.quadraticCurveTo(252, 350, u, v);
      ctx.lineWidth = 4.6 * (1 - t);
      ctx.strokeStyle = '#564733';
      ctx.stroke();
    }
    const radius = (31 + rand() * 52) * (1 - 0.23 * r);
    const hue = (sprig ? 131 : 78) + rand() * 29;
    for (let j = 0; j < 154; j++) {
      const angle = j * 2.39996,
        b = radius * Math.sqrt(rand());
      const dx = b * Math.cos(angle),
        dy = (sprig ? 0.54 : 1) * b * Math.sin(angle);
      const tone = 17 + 23 * t + 11 * rand() - dy * 0.18 + (v < 214 ? 5 : 0);
      ctx.fillStyle = 'hsl(' + hue + ', ' + (27 + rand() * 30) + '%, ' + tone + '%)';
      ctx.beginPath();
      ctx.ellipse(u + dx, v + dy, 4 + rand() * 9, 2 + rand() * 3, angle, 0, TAU);
      ctx.fill();
    }
  }
  const map = new T.CanvasTexture(image);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
// Three intersecting, slightly bowed sprays. Radial normals preserve the
// foliage's spherical lighting as the visitor moves around an outcrop.
function canopy() {
  const g = new T.BufferGeometry(),
    p = [],
    n = [],
    uv = [],
    index = [];
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 3,
      c = Math.cos(a),
      s = Math.sin(a),
      b = p.length / 3;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        const u = i - 0.5,
          v = j - 0.5;
        const x = k === 2 ? u : c * u,
          y = k === 2 ? 0.09 + v * 0.33 : v,
          z = k === 2 ? v : s * u;
        p.push(x, y, z);
        n.push(...new T.Vector3(x, y + 0.23, z).normalize().toArray());
        uv.push(i, j);
      }
    index.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}
const canopies = new WeakMap();
export function vegetation(scene, height, g, m, obstacles) {
  const rows = [];
  canopies.set(scene, rows);
  const rand = seedRandom(2203),
    twigs = seedRandom(6201);
  const foliage = leafMap(false);
  const sprays = new T.MeshStandardMaterial({
    name: '复叶 · 叶缘',
    color: 0x9aaf76,
    map: foliage,
    alphaTest: 0.59,
    roughness: 0.96,
    side: T.DoubleSide,
  });
  // A second canopy layer belongs to the individual branch tips. The
  // solid interiors and irregular leaf margins share the same attachment.
  function tuft(X, Y, Z, r, conifer) {
    const w = r * (1 + twigs() * 0.51),
      h = r * (conifer ? 0.39 : 0.86);
    clump(X, Y, Z, w * 1.36, h * 1.04, w * 1.26, conifer, 1.1 + twigs() * 0.51);
    for (let j = 0; j < 3; j++) {
      const angle = j * 2.097 + twigs() * 0.43,
        c = Math.cos(angle),
        s = Math.sin(angle);
      const depth = h * 0.49 + twigs() * h * 0.27,
        L = w * (0.51 + twigs() * 0.41);
      const a = [X - L * c, Y - depth * 0.31, Z - L * s],
        b = [X + L * c, Y - depth * 0.31, Z + L * s];
      const up = (q) => [q[0] + s * L * 0.43, q[1] + depth, q[2] - c * L * 0.43];
      g.quad(sprays, a, b, up(b), up(a));
    }
  }

  function clump(x, y, z, w, h, d = w, conifer = false, tone = 1) {
    rows.push({ x, y, z, w, h, d, conifer, tone, angle: rand() * TAU });
  }
  function tree(x, y, z, H, conifer = false, rooted = false) {
    const detailed = rooted === 'rock' || rooted === 'grove';
    const w = H * (conifer ? 0.89 : 0.92),
      a = TAU * rand();
    const L = H * (0.05 + 0.13 * rand());
    const top = [x + L * Math.cos(a), y + H * 0.87, z + L * Math.sin(a)];
    const trunk = [
      [x, y - 0.55, z],
      [x - L * 0.3, y + 0.33 * H, z + L * 0.18],
      [x + 0.56 * L * Math.cos(a), y + 0.54 * H, z + 0.42 * L * Math.sin(a)],
      top,
    ];
    const b = H * (detailed ? 0.023 : 0.027);
    g.tube(m.pine, trunk, [b * 1.5, b, b * 0.77, b * 0.18], rooted ? 7 : 5);
    const count = detailed ? 9 : rooted ? 7 : 5;
    for (let j = 0; j < count; j++) {
      const u = j / (count - 1),
        direction = a + j * 2.39996 + rand() * 0.44;
      const radius = w * (0.27 + 0.13 * rand()) * (1 - 0.64 * u);
      const p = [
        x + radius * Math.cos(direction) + u * (top[0] - x),
        y + H * (0.54 + 0.33 * u),
        z + radius * Math.sin(direction) + u * (top[2] - z),
      ];
      const start = trunk[u < 0.4 ? 1 : 2];
      g.tube(
        m.pineLight,
        [
          start,
          [
            0.44 * start[0] + 0.56 * p[0],
            0.65 * start[1] + 0.35 * p[1],
            0.44 * start[2] + 0.56 * p[2],
          ],
          p,
        ],
        [b * 0.48, b * 0.32, 0.012],
        4,
      );
      if (detailed) {
        const r = H * (conifer ? 0.127 : 0.166);
        for (let k = 0; k < 4; k++) {
          const theta = direction + k * 1.571 + twigs() * 0.47;
          const tip = [
            p[0] + r * Math.cos(theta),
            p[1] + r * (0.18 + 0.6 * twigs()),
            p[2] + r * Math.sin(theta),
          ];
          const elbow = [
            p[0] + r * 0.53 * Math.cos(theta),
            p[1] + r * 0.08,
            p[2] + r * 0.37 * Math.sin(theta),
          ];
          g.tube(m.sap, [p, elbow, tip], [b * 0.24, b * 0.16, 0.011], 4);
          tuft(...tip, r * (0.87 + 0.62 * twigs()), conifer);
        }
      } else
        clump(
          ...p,
          w * (0.39 + rand() * 0.15),
          H * (conifer ? 0.16 : 0.31),
          w * 0.49,
          conifer,
          0.95 + 0.29 * u,
        );
    }
    if (rooted && rooted !== 'rock') {
      for (let j = 0; j < 5; j++) {
        const angle = a + j * 1.2566,
          c = Math.cos(angle),
          s = Math.sin(angle);
        const root = [[x, y + b * 1.8, z]];
        for (const d of [0.38, 0.9, 1.48]) {
          const X = x + d * c,
            Z = z + d * s,
            Y = levelAt(X, Z, height);
          root.push([X, Y + (d > 1 ? -0.13 : 0.038), Z]);
        }
        g.tube(m.pine, root, [b * 0.9, b * 0.49, b * 0.27, 0.025], 5);
      }
      obstacles.push([x - b, z - b, x + b, z + b, y + H * 0.65]);
    }
  }
  return {
    tree,
    clump,
    understory() {
      const choose = seedRandom(7283);
      const ground = (x, z, H, detail = false) => {
        const p = nearby(x, z);
        if (p?.d < p?.w + 1.8 || (Math.abs(x - cable.x) < 22 && z < -403)) return;
        const y = levelAt(x, z, height);
        tree(x, y, z, H, choose() > 0.61, detail ? 'grove' : true);
      };
      for (const path of [stairs.path, forest.path, west.path, transfer.path]) {
        for (let k = 1; k < path.length; k += 18 + Math.floor(14 * choose())) {
          const p = path[k];
          for (const sign of [-1, 1]) {
            if ((p.zone === 'west' && p.s < west.at.wood.s) || (p.zone === 'plaza' && p.z < -390))
              continue;
            const [x, , z] = place(p, sign * (p.w + 3.8 + 3.9 * choose()));
            if (Math.abs(x) < 10 && p.zone === 'stairs') continue;
            ground(x, z, 3.4 + choose() * 7, p.zone === 'stairs' || choose() < 0.32);
          }
        }
        g.flush('山林 · 老树根系与枝叶');
      }
      for (let i = 0; i < 210; i++) {
        const p = stairs.path[Math.floor(choose() * stairs.path.length)];
        const [x, , z] = place(p, (choose() < 0.5 ? 1 : -1) * (p.w + 1.7 + choose() * 9));
        const y = levelAt(x, z, height);
        tuft(x, y + 0.49, z, 0.44 + 1.32 * choose(), false);
      }
      g.flush('上天梯 · 林缘灌丛');
      // Scree below the cable alignment. Outcrops collect in short tilted
      // bands and each bush starts on the exact triangular hillside.
      for (let i = 0; i < 230; i++) {
        const X = 34 + choose() * 225,
          Z = -1095 + choose() * 584;
        if (noise(X * 0.028, Z * 0.032) < -0.15) continue;
        const a = choose() * 2.6 - 1.4;
        for (let j = 0; j < 5; j++) {
          const x = X + j * 6 * Math.cos(a),
            z = Z + j * 5 * Math.sin(a);
          const y = levelAt(x, z, height);
          if ((nearby(x, z)?.d ?? 49) < 17 || Math.abs(x - cable.x) < 16) continue;
          const r = 1.6 + choose() * 4.7;
          g.oval(
            i % 4 === 0 ? m.edge : m.weathered,
            x,
            y - r * 0.41,
            z,
            r * 1.31,
            r * 0.74,
            r * 0.9,
            a * 0.42,
            7,
            4,
          );
          if (i % 11 === 0 && j === 2) tree(x, y, z, r * 1.74, true, 'rock');
          else clump(x, y + 0.38 * r, z, r * 1.65, r * 0.77, r * 1.5, false, 0.84);
        }
      }
      g.flush('快线 · 崖麓碎石');
    },
  };
}
export function addFlora(scene, height) {
  const rows = canopies.get(scene) ?? [],
    rand = seedRandom(1232);
  const leafSprays = canopy(),
    mat = crownMaterial();
  const materials = [false, true].map(
    (sprig) =>
      new T.MeshLambertMaterial({
        name: sprig ? '崖松' : '栎林',
        map: leafMap(sprig),
        side: T.DoubleSide,
        alphaTest: 0.48,
        emissive: 0x081204,
      }),
  );

  function plant(x, z, h, w) {
    if (
      (Math.abs(x - cable.x) < 21 && z < -391) ||
      (Math.abs(x) < 30 && Math.abs(z) < 52) ||
      (x > -78 && x < 110 && z > -441 && z < -348)
    )
      return;
    const p = nearby(x, z);
    if (
      p &&
      (p.d < p.w + 0.59 * w + 1.6 ||
        (p.zone === 'belts' && p.d < 10) ||
        (p.zone === 'west' && p.s < west.at.wood.s && p.d < 24))
    )
      return;
    const y = levelAt(x, z, height);
    rows.push({
      x,
      y: y + 0.11 * h,
      z,
      w,
      h: h * 0.79,
      d: w,
      conifer: rand() < 0.26,
      tone: 0.62 + 0.42 * rand(),
      angle: rand() * TAU,
    });
  }
  for (const { zone, path } of sections) {
    if (zone === 'tunnel' || zone === 'belts') continue;
    for (let j = 0; j < path.length; j += zone === 'stairs' ? 2 : zone === 'road' ? 3 : 2) {
      const p = path[j];
      for (const side of [-1, 1]) {
        const [x, , z] = place(p, side * (p.w + 4 + rand() * (zone === 'stairs' ? 78 : 16)));
        plant(x, z, 2 + rand() * 4, 3.5 + rand() * 7.6);
      }
    }
  }
  // Fill the north-facing coomb in connected stands with feathered edges.
  for (let i = 0; i < 10800; i++) {
    const x = rand() * 555 - 275,
      z = -493 + rand() * 479;
    const q = noise(x * 0.04, z * 0.055) + noise(x * 0.016, z * 0.024);
    if ((q < -0.77 && Math.abs(x) > 44) || (Math.abs(x) > 163 && q < 0.22)) continue;
    const r = 3.5 + rand() * 7.5;
    plant(x, z, r * 0.64, r * 1.54);
  }
  for (let i = 0; i < 6600; i++) {
    const x = -831 + rand() * 912,
      z = -2357 + rand() * 1910;
    if (noise(x / 112, z / 87) < -0.18) continue;
    const r = 7 + rand() * 9;
    plant(x, z, r * 0.61, r * 1.42);
  }
  for (let i = 0; i < 1550; i++) {
    const X = -184 + rand() * 505,
      Z = -1397 + rand() * 942;
    if (noise(X * 0.025, Z * 0.034) < -0.21) continue;
    for (let j = 0; j < 6; j++) {
      const x = X + rand() * 19 - 9,
        z = Z + rand() * 18 - 8,
        r = 2.7 + rand() * 7;
      plant(x, z, r * 0.72, r * 1.45);
    }
  }
  for (let i = 0; i < 16800; i++) {
    const x = -1590 + rand() * 2700,
      z = -2470 + rand() * 3670;
    if (noise(x / 125, z / 83) + rand() * 0.68 < -0.23) continue;
    const near = Math.abs(x) < 505 && Math.abs(z) < 1495;
    plant(x, z, near ? 2 + rand() * 4 : 5 + rand() * 9, near ? 6 + rand() * 8 : 14 + rand() * 18);
  }
  const visible = [],
    groups = new Map(),
    obj = new T.Object3D(),
    tint = new T.Color();
  for (const row of rows) {
    const p = nearby(row.x, row.z);
    if (
      p &&
      p.d < 0.71 * Math.max(row.w, row.d) + 1.22 &&
      row.y - 0.56 * row.h < p.y + 2.15 &&
      row.y + 0.59 * row.h > p.y + 0.11
    )
      continue;
    const key = [Math.floor(row.x / 480), Math.floor(row.z / 480), +row.conifer].join(',');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  for (const cluster of groups.values()) {
    const m = materials[+cluster[0].conifer];
    const inst = new T.InstancedMesh(
      crown(cluster.length + 994, cluster[0].conifer),
      mat,
      cluster.length,
    );
    inst.name = m.name;
    inst.userData.flora = true;
    inst.receiveShadow = true;
    for (let i = 0; i < cluster.length; i++) {
      const { x, y, z, w, h, d, angle, tone } = cluster[i];
      obj.position.set(x, y, z);
      obj.rotation.y = angle;
      obj.scale.set(w, h, d);
      obj.updateMatrix();
      inst.setMatrixAt(i, obj.matrix);
      tint
        .setRGB(0.54 + rand() * 0.36, 0.67 + rand() * 0.22, 0.64 + rand() * 0.33)
        .multiplyScalar(tone);
      inst.setColorAt(i, tint);
    }
    scene.add(inst);
    // Close leaves soften the outer silhouette in WebGL. The packed GLB
    // preserves the solid crown beneath them, avoiding alpha sorting.
    if (typeof window !== 'undefined') {
      const leaves = new T.InstancedMesh(leafSprays, m, cluster.length);
      leaves.instanceMatrix = inst.instanceMatrix;
      leaves.instanceColor = inst.instanceColor;
      visible.push({ inst, leaves });
      leaves.name = m.name + ' · 叶簇';
      leaves.receiveShadow = true;
      scene.add(leaves);
    }
  }
  canopies.delete(scene);
  const season = (snow) => {
    mat.color.set(snow ? 0xadc2bb : 0x4b6a32);
    materials.forEach((m) => m.color.set(snow ? 0x909e98 : 0xffffff));
  };
  season.focus = (position, high) => {
    for (const { inst, leaves } of visible) {
      if (!inst.boundingSphere) inst.computeBoundingSphere();
      const d = position.distanceTo(inst.boundingSphere.center);
      inst.visible = d < (high ? 1120 : 685);
      leaves.visible = d < (high ? 2750 : 1920);
    }
  };
  return season;
}
