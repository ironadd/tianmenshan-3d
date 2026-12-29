import { CatmullRomCurve3, Vector3 } from 'three';

export const stair = {
  flights: [162, 167, 176, 171, 170, 153],
  rise: 0.16,
  run: 0.295,
  landing: 4.55,
  start: -350,
};
export const plaza = -999 * stair.rise;
export const cable = { x: 129, lo: -677, hi: plaza, north: -2593, south: -434, span: 2159 };
const { sin, cos, PI, hypot } = Math;
const seg = (x, y, z, id, label) => ({ x, y, z, grade: y, id, label });
function line(points, zone, w) {
  let s = 0;
  const stops = {},
    labels = [],
    at = {};
  points.forEach((p, i) => {
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(i + 1, points.length - 1)];
    if (i) s += hypot(a.x - p.x, a.z - p.z);
    const d = hypot(a.x - b.x, a.z - b.z);
    p.s = s;
    p.w = p.w ?? w;
    p.zone = zone;
    p.nx = (a.z - b.z) / d;
    p.nz = (b.x - a.x) / d;
    p.angle = Math.atan2(p.nx, p.nz);
    if (p.id) {
      stops[p.id] = i;
      labels.push([p.label, i]);
      at[p.id] = p;
    }
  });
  return { path: points, stops, labels, zone, at };
}
function sample(controls, zone, w) {
  const path = [],
    n = controls.length - 1,
    curve = new CatmullRomCurve3(controls.map(([x, , z]) => new Vector3(x, 0, z)));
  for (let i = 0; i < n; i++) {
    const [x, y, z] = controls[i],
      [X, Y, Z] = controls[i + 1];
    const count = Math.ceil(Math.max(hypot(x - X, z - Z) / 0.76, Math.abs(y - Y) / 0.142)),
      steps = Math.round(Math.abs(Y - y) / 0.142);
    for (let j = 0; j < count; j++) {
      if (j === 0) {
        path.push(seg(...controls[i]));
        continue;
      }
      const t = j / count,
        p = curve.getPoint((i + t) / n);
      const grade = y + (Y - y) * t,
        h = steps ? y + ((Y - y) * Math.round(t * steps)) / steps : y;
      path.push({ ...seg(p.x, h, p.z), grade });
    }
  }
  path.push(seg(...controls[n]));
  return line(path, zone, w);
}
export const place = (p, side = 0, dy = 0) => [p.x + side * p.nx, p.y + dy, p.z + side * p.nz];
export const transfer = sample(
  [
    [129, plaza, -434, 'arrival', '快线上站'],
    [129, plaza, -421],
    [105, plaza, -411],
    [70, plaza, -421],
    [21, plaza, -417],
    [0, plaza, -394, 'plaza', '天门洞广场'],
    [0, plaza, -370, 'paifang', '天门牌楼'],
    [0, plaza, -350, 'start', '上天梯'],
  ],
  'plaza',
  3.6,
);
const steps = [];
let z0 = stair.start,
  num = 0;
for (const [i, n] of stair.flights.entries()) {
  for (let j = 0; j < n; j++) {
    const p = seg(0, plaza + num * stair.rise, z0);
    if (num === 0) Object.assign(p, { id: 'stair', label: '上天梯' });
    p.step = num;
    p.w = 6.6 - (2.72 * num) / 999;
    steps.push(p);
    z0 += stair.run;
    num++;
  }
  if (i < 5) {
    const name = ['如意', '青云', '长生', '琴瑟', '有余'][i];
    for (let j = 0; j < 7; j++) {
      const p = seg(0, plaza + num * stair.rise, z0);
      if (!j) Object.assign(p, { id: 'rest' + i, label: name + '台' });
      p.w = 6.6 - (2.72 * num) / 999;
      steps.push(p);
      z0 += stair.landing / 7;
    }
  }
}
steps.push(seg(0, 0, z0, 'sill', '天门槛'));
export const stairs = line(steps, 'stairs', 3.88);
export const tunnel = sample(
  [
    [0, 0, z0],
    [0, 0, -14],
    [0, 0, 1, 'cave', '天门洞'],
    [0, 0, 26],
    [0, 0, 43, 'south', '南洞口'],
    [-14, 0, 58],
    [-31, 0, 65],
    [-42, 0, 65, 'escalator', '穿山扶梯入口'],
  ],
  'tunnel',
  2.4,
);

// The upper transfer uses seven distinct inclined belts with level landings.
const ramp = [];
for (let i = 0; i < 7; i++) {
  for (let j = 0; j < 58; j++) {
    const p = seg(-42 - i * 49 - (j * 42) / 58, i * 26 + (j * 26) / 58, 65);
    if (!j && i) {
      p.id = 'belt' + i;
      p.label = '扶梯 ' + (i + 1) + ' 段';
    }
    ramp.push(p);
  }
  for (let j = 0; j < 10; j++) ramp.push(seg(-42 - i * 49 - 42 - j * 0.7, (i + 1) * 26, 65));
}
ramp[0].id = 'enter';
ramp[0].label = '穿山扶梯入口';
ramp.push(seg(-385, 182, 65, 'summit', '山顶站'));
export const belts = line(ramp, 'belts', 1.87);
export const forest = sample(
  [
    [-385, 182, 65],
    [-404, 183, 65],
    [-447, 192, 91],
    [-518, 202, 93],
    [-561, 217, 48],
    [-538, 236, -8],
    [-496, 249, -17],
    [-471, 255, 2],
    [-454, 255, 2, 'cloud', '云梦仙顶'],
    [-437, 255, 2],
    [-426, 244, -49],
    [-454, 223, -107],
    [-504, 213, -156, 'junction', '西线岔口'],
    [-531, 204, -204],
    [-548, 204, -204, 'rim', '凌霄台'],
  ],
  'forest',
  1.85,
);
export const west = sample(
  [
    [-548, 204, -204, 'west', '凌霄台'],
    [-620, 193, -203],
    [-662, 189, -164, 'lookout', '观景长廊'],
    [-704, 181, -152, 'glass', '西线玻璃栈道'],
    [-738, 181, -125],
    [-756, 181, -91],
    [-799, 172, -30],
    [-823, 166, 32, 'pass', '倚虹关'],
    [-829, 151, 111],
    [-807, 143, 166, 'guigu', '鬼谷栈道'],
    [-820, 141, 229],
    [-854, 138, 250],
    [-869, 136, 328, 'cliff', '悬崖折廊'],
    [-874, 131, 390],
    [-912, 127, 429],
    [-924, 127, 494, 'bridge', '鬼谷天堑'],
    [-924, 127, 548],
    [-924, 127, 624, 'endBridge', '索桥南端'],
    [-907, 128, 700],
    [-867, 125, 728],
    [-838, 121, 773, 'wood', '林间栈道'],
    [-802, 119, 837],
    [-771, 118, 885],
    [-723, 122, 927],
    [-717, 122, 965, 'temple', '天门山寺'],
  ],
  'west',
  1.56,
);
export const glassStart = west.at.glass.s;
for (const p of west.path) {
  p.glass = p.s >= glassStart && p.s < glassStart + 60;
  if (p.s > west.at.bridge.s && p.s < west.at.endBridge.s) {
    const u = (p.s - west.at.bridge.s) / (west.at.endBridge.s - west.at.bridge.s);
    p.grade = p.y = 127 - 3.5 * sin(PI * u);
  }
}
// The bending alignment follows groups of hairpins, short saddles and
// longer diagonal traverses. Its individual turns are artistic approximations.
function buildRoad() {
  const controls = [
    [-268, -2429],
    [-301, -2358],
    [-366, -2329],
    [-504, -2356],
    [-571, -2331],
    [-653, -2261],
    [-733, -2270],
    [-788, -2241],
    [-802, -2206],
    [-753, -2178],
    [-361, -2156],
    [-208, -2177],
    [-175, -2159],
    [-167, -2123],
    [-219, -2109],
    [-313, -2094],
    [-394, -2052],
    [-492, -2104],
    [-579, -2113],
    [-622, -2084],
    [-618, -2047],
    [-549, -1998],
    [-598, -1977],
    [-650, -1916],
    [-724, -1884],
    [-808, -1860],
    [-888, -1786],
    [-946, -1762],
    [-968, -1714],
    [-937, -1692],
    [-897, -1730],
    [-788, -1786],
    [-706, -1814],
    [-585, -1883],
    [-528, -1890],
    [-435, -1820],
    [-454, -1778],
    [-553, -1758],
    [-636, -1681],
    [-740, -1654],
    [-786, -1577],
    [-738, -1543],
    [-639, -1544],
    [-589, -1606],
    [-532, -1623],
    [-394, -1648],
    [-335, -1703],
    [-238, -1719],
    [-159, -1753],
    [-104, -1746],
    [-86, -1699],
    [-151, -1663],
    [-273, -1648],
    [-336, -1582],
    [-459, -1559],
    [-470, -1530],
    [-355, -1515],
    [-328, -1493],
    [-474, -1442],
    [-567, -1440],
    [-617, -1479],
    [-706, -1424],
    [-789, -1420],
    [-887, -1464],
    [-929, -1462],
    [-946, -1427],
    [-753, -1243],
    [-618, -1265],
    [-527, -1236],
    [-464, -1285],
    [-385, -1372],
    [-279, -1381],
    [-187, -1435],
    [-145, -1419],
    [-49, -1310],
    [-41, -1270],
    [-156, -1222],
    [-310, -1198],
    [-415, -1137],
    [-557, -1172],
    [-685, -1143],
    [-778, -1171],
    [-903, -1161],
    [-941, -1124],
    [-887, -1071],
    [-797, -1107],
    [-691, -1065],
    [-562, -1107],
    [-446, -1071],
    [-285, -1137],
    [-228, -1127],
    [-226, -1089],
    [-321, -1062],
    [-437, -1029],
    [-624, -1031],
    [-843, -966],
    [-872, -923],
    [-836, -894],
    [-759, -927],
    [-643, -923],
    [-504, -970],
    [-344, -961],
    [-249, -1012],
    [-183, -1006],
    [-181, -962],
    [-457, -854],
    [-441, -818],
    [-349, -826],
    [-226, -861],
    [-143, -866],
    [-88, -921],
    [-27, -910],
    [-13, -866],
    [-63, -845],
    [-134, -805],
    [-259, -787],
    [-379, -752],
    [-494, -771],
    [-536, -739],
    [-477, -704],
    [-335, -696],
    [-295, -644],
    [-408, -603],
    [-467, -563],
    [-431, -529],
    [-346, -561],
    [-296, -590],
    [-155, -592],
    [-110, -651],
    [-72, -668],
    [-46, -639],
    [-92, -554],
    [-173, -523],
    [-256, -519],
    [-293, -493],
    [-256, -464],
    [-199, -485],
    [-134, -484],
    [-70, -511],
    [-44, -483],
    [-42, -417],
    [-53, -383],
  ];
  const c = new CatmullRomCurve3(controls.map(([x, z]) => new Vector3(x, 0, z)));
  c.arcLengthDivisions = 6840;
  c.updateArcLengths();
  const points = c.getSpacedPoints(5899);
  const bottom = -813,
    rise = plaza - bottom;
  const sample = (ratio) => {
    const points3 = [],
      gains = [0];
    let length = 0;
    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      const x = -53 + (point.x + 53) * ratio,
        z = point.z;
      if (i) {
        const prev = points3[i - 1],
          d = hypot(x - prev.x, z - prev.z);
        const slope =
          0.064 + (0.025 * (z - prev.z)) / d + 0.011 * sin(i * 0.0054) - 0.008 * sin(i * 0.013);
        gains.push(gains[i - 1] + d * slope * (z > -458 ? 0 : 1));
      }
      points3.push(seg(x, 0, z));
    }
    for (let i = 0; i < points3.length; i++) {
      const p = points3[i];
      p.grade = p.y = bottom + (rise * gains[i]) / gains.at(-1);
      if (i) {
        const a = points3[i - 1];
        length += hypot(p.x - a.x, p.y - a.y, p.z - a.z);
      }
    }
    return { path: points3, length };
  };
  let lo = 0.55,
    hi = 1;
  for (let j = 0; j < 25; j++) {
    const k = (lo + hi) / 2;
    if (sample(k).length > 10770) hi = k;
    else lo = k;
  }
  const p = sample((lo + hi) / 2).path;
  const curvature = [];
  for (let i = 16; i < p.length - 20; i++) {
    const a = p[i - 8],
      b = p[i],
      c = p[i + 8];
    const t = Math.atan2(b.z - a.z, b.x - a.x) - Math.atan2(c.z - b.z, c.x - b.x);
    curvature.push({ i, score: 1 - cos(t) });
  }
  const peaks = [];
  for (const { i } of curvature.sort((a, b) => b.score - a.score)) {
    if (peaks.every((k) => Math.abs(i - k) > 29)) peaks.push(i);
    if (peaks.length === 99) break;
  }
  peaks
    .sort((a, b) => a - b)
    .forEach((index, i) => {
      const q = p[index];
      q.turn = i + 1;
      if (i % 9 === 8 || !i)
        Object.assign(q, { id: 'curve' + (i + 1), label: '第 ' + (i + 1) + ' 弯' });
    });
  p[0].id = 'road';
  p[0].label = '通天大道';
  p.at(-1).id = 'parking';
  p.at(-1).label = '山腰停车坪';
  return line(p, 'road', 3.86);
}
export const road = buildRoad();
// Cable speeds in the viewer are accelerated. The inter-tower sag is
// explicitly sampled by the cabins as well as by the drawn track.
export const spans = [
  [0, -677],
  [22, -677],
  [75, -653],
  [316, -551],
  [561, -465],
  [783, -386],
  [1010, -341],
  [1224, -318],
  [1420, -296],
  [1699, -243],
  [1941, -173],
  [2084, plaza],
  [2159, plaza],
];
export function rope(s, side = 0) {
  const k = spans.findIndex(([d]) => d >= s && d > 0);
  const [a, h] = spans[k - 1],
    [b, H] = spans[k],
    t = (s - a) / (b - a);
  const sag = H === h ? 0 : (b - a) * 0.078 * t * (1 - t);
  return [cable.x + side, h + t * (H - h) - sag, cable.north + s];
}
const cablePath = [];
for (let s = 0; s <= cable.span; s++) {
  const p = seg(...rope(s));
  const k = spans.findIndex(([d]) => s === d);
  if (k >= 0) {
    p.id = 'tower' + k;
    p.label = k === 0 ? '快线下站' : k === spans.length - 1 ? '快线上站' : '索塔 ' + k;
  }
  cablePath.push(p);
}
export const ropeway = line(cablePath, 'ropeway', 1.5);
export const sections = [transfer, stairs, tunnel, belts, forest, west, road];
export const positions = Object.assign({}, ...sections.map((s) => s.at), ropeway.at);

// Short, plan-space segments shared by the DEM, vegetation and clearance queries.
const grid = new Map();
const key = (i, j) => i + j * 8192;
const tile = 24;
for (const { path, zone } of sections) {
  let a = path[0];
  for (let i = 1; i < path.length; i++) {
    const b = path[i];
    if (b.s - a.s < 4.8 && i < path.length - 1) continue;
    const dx = b.x - a.x,
      dz = b.z - a.z;
    const e = { a, b, dx, dz, zone, len: Math.hypot(dx, dz) };
    for (let u = Math.floor((a.x - 56) / tile); u <= Math.floor((a.x + 56) / tile); u++) {
      for (let v = Math.floor((a.z - 56) / tile); v <= Math.floor((a.z + 56) / tile); v++) {
        const id = key(u, v);
        if (!grid.has(id)) grid.set(id, []);
        grid.get(id).push(e);
      }
    }
    a = b;
  }
}
export function nearby(x, z, zone = null) {
  const segments = grid.get(key(Math.floor(x / tile), Math.floor(z / tile)));
  if (!segments) return null;
  let best = 49 * 49,
    selected,
    u;
  for (const edge of segments) {
    if (zone && edge.zone !== zone) continue;
    const { a, dx, dz, len } = edge;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (len * len)));
    const d = (x - a.x - dx * t) ** 2 + (z - a.z - dz * t) ** 2;
    if (d >= best) continue;
    best = d;
    selected = edge;
    u = t;
  }
  if (!selected) return null;
  const { a, b, dx, dz, len } = selected;
  const mix = (k) => a[k] + u * (b[k] - a[k]);
  return {
    d: Math.sqrt(best),
    lateral: ((z - a.z) * dx - (x - a.x) * dz) / len,
    y: mix('grade'),
    w: mix('w'),
    s: mix('s'),
    zone: a.zone,
  };
}

function route(name, parts) {
  const walk = [],
    labels = [];
  let length = 0,
    entry = null,
    exit = null;
  for (const section of parts) {
    if (section === ropeway) entry = length;
    for (const point of section.path) {
      const p = place(point),
        q = walk.at(-1);
      const d = q ? hypot(...q.map((x, i) => p[i] - x)) : 0;
      if (walk.length && d < 0.0001) continue;
      length += d;
      if (point.label) labels.push([point.label, length]);
      walk.push(p);
    }
    if (section === ropeway) exit = length;
  }
  const stops = labels.map(([label, d]) => [label, d / length]);
  return { name, walk, stops, length, entry, exit, start: labels[0][0], end: labels.at(-1)[0] };
}
export const trails = [
  route('全程 · 快线至天门山寺', [ropeway, ...sections.slice(0, -1)]),
  route('天门洞 · 九百九十九阶', [transfer, stairs, tunnel]),
  route('山腹 · 七段扶梯与云梦仙顶', [belts, forest]),
  route('天门洞快线 · 索道上行', [ropeway, transfer]),
  route('山顶西线 · 玻璃与鬼谷栈道', [west]),
  route('通天大道 · 盘山公路', [road]),
];
