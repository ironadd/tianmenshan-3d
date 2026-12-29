import * as T from 'three';
import { workshop } from './geometry.js';
import { finishes } from './finishes.js';
import { walkwayHeight } from './height.js';
import { vegetation } from './flora.js';
import { portal } from './limestone.js';
import { gondolas } from './cable.js';
import { architecture } from './architecture.js';
import { trails, positions, place, forest, west, road, stairs, belts, transfer } from './plan.js';

const eye = (id, y = 1.8, x = 0) => place(positions[id], x, y);
const along = (section, id, k, y = 1.8, x = 0) => place(section.path[section.stops[id] + k], x, y);
const shots = [
  [
    'gate',
    '天门洞开',
    '从北面望向山门，石阶从广场穿过两道崖壁，一直伸向透亮的洞口。',
    [-17, -114, -533],
    [0, -44, -144],
  ],
  [
    'cable',
    '天门洞快线',
    '两道钢索顺山谷攀升。选「乘缆车」进入上行舱，再朝远处的天门洞出发。',
    [151, -268, -1017],
    [137, -268.3, -1000],
    3,
    true,
  ],
  [
    'ribbon',
    '通天大道',
    '回头弯一层接一层，沿着山腰铺开。选「徒步」可从第一弯沿路面上行。',
    [387, 134, -1344],
    [-369, -427, -1212],
    5,
  ],
  [
    'turns',
    '九十九弯',
    '外侧的砌石挡墙托起路面，从高处能望见下方的几层弯道。',
    [-26, -79, -921],
    [-241, -339, -993],
    5,
  ],
  [
    'forecourt',
    '天门洞广场',
    '走出索道上站，沿广场横过谷口。层叠的黛瓦和朱色梁枋标出了登山口。',
    eye('plaza', 3),
    [0, -152, -366],
    1,
    true,
  ],
  [
    'ascent',
    '上天梯',
    '从这里数到天门槛，需要登上九百九十九级台阶。',
    eye('stair', 3.34),
    [0, -81, -205],
    1,
    true,
  ],
  [
    'ruyi',
    '如意台',
    '如意、青云、长生、琴瑟和有余，五座休息台把天梯隔成六段。',
    eye('rest0'),
    [0, -72, -192],
    1,
    true,
  ],
  [
    'half',
    '长生台',
    '回望谷口，牌楼和广场已经缩小到两排栏杆之间。',
    eye('rest2', 2),
    [0, -158, -381],
    1,
    true,
  ],
  [
    'sill',
    '天门槛',
    '跨过最后一级台阶，头顶石灰岩的裂隙一直延伸到洞顶。',
    eye('sill', 1.8),
    [0, 52, 5],
    1,
    true,
  ],
  [
    'chamber',
    '天门洞',
    '洞的南北两侧透光，洞顶和湿润的岩壁在近处显出深浅不一的灰色。',
    eye('cave', 2.4),
    [0, 15, 40],
    1,
    true,
  ],
  [
    'window',
    '南洞回望',
    '从山背望穿天然拱门，能看见北面的峡谷和天光。',
    [1, 44, 118],
    [0, 56, -6],
    1,
  ],
  [
    'transfer',
    '穿山扶梯',
    '从南洞口折向西，分七段上行。两道灯带标出了山腹中的通道。',
    along(belts, 'belt1', 6),
    along(belts, 'belt1', 30),
    2,
    true,
  ],
  [
    'summit',
    '云梦仙顶',
    '从山巅观景阁眺望群峰。石灰岩台地上，山林沿着陡崖向四面铺开。',
    [-540, 295, -46],
    [-454, 245, 2],
    2,
  ],
  [
    'edge',
    '凌霄台',
    '由此走上西线栈道，脚下是断崖，远处是澧水河谷。',
    eye('rim', 2.23, 0.31),
    along(west, 'west', 51),
    4,
    true,
  ],
  [
    'glass',
    '玻璃栈道',
    '山路贴着岩壁转弯。看向脚下，透过钢框间的玻璃能看到山谷。',
    along(west, 'glass', 20, 1.76, 0.38),
    along(west, 'glass', 26, 0.24, 0.52),
    4,
    true,
  ],
  [
    'above',
    '绝壁悬廊',
    '隔着山谷看玻璃廊道，能辨认外侧钢柱和栈道下的斜撑。',
    [-795, 204, -221],
    [-733, 182, -125],
    4,
  ],
  [
    'pass',
    '倚虹关',
    '沿西线折向南面，林木和岩壁之间留着一条窄路。',
    eye('pass'),
    along(west, 'pass', 18),
    4,
    true,
  ],
  [
    'guigu',
    '鬼谷栈道',
    '木栏外是深谷，左手边的岩面沿着栈道起伏。',
    eye('guigu', 1.86, 0.08),
    along(west, 'guigu', 22, 1.29),
    4,
    true,
  ],
  [
    'cliff',
    '悬崖折廊',
    '从外侧回看，栈道绕过凸出的石灰岩山肩。',
    [-974, 157, 268],
    eye('cliff'),
    4,
  ],
  [
    'bridge',
    '鬼谷天堑',
    '到达北锚点，沿桥面走过两山间的缺口。',
    eye('bridge'),
    eye('endBridge'),
    4,
    true,
  ],
  [
    'suspension',
    '峡谷索桥',
    '两端的钢架挑起主缆，桥面随山谷的跨度向下微垂。',
    [-1051, 152, 535],
    [-924, 126, 557],
    4,
  ],
  [
    'grove',
    '林间栈道',
    '走出绝壁，转入山顶的常绿林，山门就在坡后的空地上。',
    eye('wood'),
    along(west, 'wood', 18),
    4,
    true,
  ],
  [
    'temple',
    '天门山寺',
    '西线抵达山门。穿过朱柱间的门廊，庭院两侧是钟楼和鼓楼。',
    [-727, 130, 934],
    [-717, 126, 970],
    4,
  ],
  [
    'aerial',
    '天门山全景',
    '从高处辨认索道、盘山公路、石阶与山顶台地的高差。',
    [429, 812, -1690],
    [-279, -61, -282],
  ],
];
export const views = shots.map(([id, name, desc, eye, target, route = 0, fixed = false]) => ({
  id,
  name,
  desc,
  eye,
  target,
  route,
  fixed,
}));
export function buildLandmarks({ scene, height }) {
  const g = workshop(scene),
    m = finishes(),
    obstacles = [];
  const lights = new T.MeshStandardMaterial({
    name: '灯笼与灯带',
    emissive: 0xffbc63,
    emissiveIntensity: 0.84,
    color: 0xf4b04d,
  });
  const plants = vegetation(scene, height, g, m, obstacles);
  portal(g, m, plants, obstacles, height);
  architecture(g, m, lights);
  const cable = gondolas(scene, g, m, lights, height, obstacles);
  plants.understory();
  let cablePortrait = false;
  return {
    focus(id) {
      cablePortrait = id === 'cable';
    },
    views,
    trails,
    obstacles,
    walk: trails[0].walk,
    walkwayHeight,
    ride: cable.ride,
    update(t, camera, options) {
      lights.emissiveIntensity = options?.mode === 'night' ? 3.65 : 0.84;
      cable.move(cablePortrait ? 0 : t);
    },
  };
}
