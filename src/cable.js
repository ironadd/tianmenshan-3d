import * as T from 'three';
import { cable, spans, rope } from './plan.js';
import { workshop, sides } from './geometry.js';
import { clamp } from './height.js';

export function gondolas(scene, g, m, lights, height, obstacles) {
  const zinc = new T.MeshStandardMaterial({
    name: '钢桁架',
    color: 0x818e99,
    roughness: 0.48,
    metalness: 0.53,
  });
  const enamel = new T.MeshStandardMaterial({
    name: '缆车红漆',
    color: 0xc62d16,
    roughness: 0.28,
    metalness: 0.28,
  });
  const glazed = new T.MeshStandardMaterial({
    name: '观景舱玻璃',
    color: 0x8eb8c7,
    roughness: 0.19,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const cars = [];
  function cabin(label, side, s, driver = false) {
    const group = new T.Group();
    group.name = label;
    scene.add(group);
    const car = workshop(group),
      n = driver ? glazed : m.glass;
    for (const i of sides) {
      car.box(enamel, 1.58 * i, 0.34, 0, 0.17, 0.76, 4.09);
      car.box(n, 1.56 * i, 1.46, 0, 0.097, 1.63, 3.89);
      car.box(m.frame, 1.3 * i, 0.47, 0, 0.4, 0.14, 3.6);
      car.box(m.iron, 1.51 * i, 2.34, 0, 0.24, 0.18, 4.06);
      for (const j of sides) {
        car.box(m.iron, 1.49 * i, 1.33, j * 1.98, 0.19, 2.61, 0.21);
        car.box(enamel, 1.39 * i, 0.37, j * 1.98, 0.44, 0.75, 0.13);
      }
      car.box(enamel, 0, 2.41, i * 2.01, 3.08, 0.29, 0.2);
      if (!driver) {
        car.box(n, 0, 1.46, 1.98 * i, 3.06, 1.74, 0.08);
        car.box(enamel, 0, 0.35, 1.98 * i, 3.11, 0.79, 0.14);
      }
      car.tube(
        zinc,
        [
          [1.42 * i, 2.56, 0],
          [0.36 * i, 3.55, 0],
          [0.025 * i, 4.31, 0],
        ],
        0.097,
        6,
      );
      car.tube(
        zinc,
        [
          [0, 4.2, 0.24 * i],
          [0, 5.13, 0.36 * i],
        ],
        0.118,
        6,
      );
      car.box(lights, 0, 2.24, i * 1.86, 1.78, 0.078, 0.084);
    }
    car.box(m.iron, 0, 5.22, 0, 0.51, 0.32, 1.17);
    car.box(m.tile, 0, -0.079, 0, 3.25, 0.153, 4.14);
    car.box(enamel, 0, 2.59, 0, 3.4, 0.27, 4.27);
    car.flush(label);
    group.position.fromArray(rope(s, side));
    cars.push(group);
    return group;
  }
  const main = cabin('快线 · 观景舱', 0, 0, true);
  for (let i = 0; i < 10; i++)
    cabin('快线 · 下行 ' + (i + 1), 10.8, (cable.span * (i + 0.37)) / 10);
  const track = Array.from({ length: 361 }, (_, i) => (i / 360) * cable.span);
  for (const offset of [0, 10.8]) {
    g.tube(
      m.iron,
      track.map((t) => {
        const [x, y, z] = rope(t, offset);
        return [x, y + 5.28, z];
      }),
      0.096,
      6,
    );
  }
  for (const [s, y] of spans.slice(1, -1)) {
    const [x, , z] = rope(s, 5.4);
    const foot = Math.min(height(x, z) - 14, y - 10),
      h = y + 4.68 - foot;
    g.at(x, foot, z, 0, () => {
      g.box(m.base, 0, 5, 0, 4.95, 14, 4.95);
      const n = Math.ceil(h / 4.6),
        length = h / n;
      const radius = (j) => 1.8 - (0.79 * j) / n;
      for (const a of sides) {
        for (const b of sides)
          g.tube(
            zinc,
            [
              [a * 1.8, 0, b * 1.8],
              [a * 1.01, h, b * 1.01],
            ],
            0.14,
            7,
          );
        for (let j = 0; j < n; j++) {
          for (const b of sides) {
            const r = radius(j),
              R = radius(j + 1);
            g.tube(
              zinc,
              [
                [r * a, j * length, r * b],
                [R * a, (j + 1) * length, -R * b],
              ],
              0.061,
              4,
            );
            g.tube(
              zinc,
              [
                [r * a, j * length, r * b],
                [-R * a, (j + 1) * length, R * b],
              ],
              0.061,
              4,
            );
          }
          g.box(zinc, 0, j * length, radius(j) * a, 2 * radius(j), 0.11, 0.12);
        }
        g.box(zinc, 5.4 * a, h + 0.29, 0, 0.31, 0.58, 4.8);
        for (const b of sides)
          g.tube(
            zinc,
            [
              [a, h - 1.1, b],
              [5.39 * a, h, b],
            ],
            0.15,
            6,
          );
        for (let k = 0; k < 8; k++)
          g.oval(m.iron, 5.4 * a, h + 0.49, k * 0.52 - 1.78, 0.21, 0.18, 0.17, 0, 8, 4);
      }
      g.box(zinc, 0, h, 0, 13, 0.52, 2.79);
    });
    obstacles.push([x - 2.5, z - 2.5, x + 2.5, z + 2.5, y + 6.45]);
  }
  for (const [z, y, angle] of [
    [cable.north, cable.lo, 0],
    [cable.south, cable.hi, Math.PI],
  ]) {
    const x = cable.x + 5.4;
    g.at(x, y, z, angle, () => {
      g.box(m.base, 0, -2.14, 0, 27, 4.02, 31);
      g.box(m.tile, 0, 8.25, 0, 28.31, 0.88, 30.05);
      g.box(enamel, 0, 7.53, 0, 28.21, 0.6, 29.99);
      for (const a of sides) {
        for (let i = 0; i < 6; i++) g.box(zinc, 11.64 * a, 3.85, i * 5 - 12.5, 0.75, 7.95, 0.75);
        g.box(m.glass, 11.61 * a, 4.3, 0, 0.29, 5.25, 25);
        g.box(m.plaster, 11.62 * a, 0.72, 0, 0.36, 1.83, 25.8);
        g.box(zinc, 5.41 * a, 6.45, 0, 1.41, 0.82, 28);
      }
      g.box(m.frame, 0, 7.1, 15.09, 11.2, 2.05, 0.21);
      g.panel(m.lettering('天门洞快线索道', 'plaque'), 0, 7.14, 15.22, 9.08, 1.79);
    });
    obstacles.push([x - 14, z - 15, x + 14, z + 15, y + 8.71]);
  }
  g.flush('天门洞快线 · 索塔与站房');
  return {
    ride(position) {
      if (!position) main.position.fromArray(rope(0));
      else main.position.set(cable.x, position.y, clamp(position.z, cable.north, cable.south));
    },
    move(time) {
      for (let i = 1; i < cars.length; i++) {
        const t = ((cable.span * (i - 0.63)) / 10 - time * 12.2) % cable.span;
        cars[i].position.fromArray(rope((t + cable.span) % cable.span, 10.8));
      }
    },
  };
}
