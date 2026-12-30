# 天门山 · 张家界 ｜ Tianmen Mountain

**[在线游览 · Live tour ↗](https://ironadd.github.io/tianmenshan-3d/)**　·　[模型下载 · Blender + GLB](https://github.com/ironadd/tianmenshan-3d/releases/latest/download/tianmenshan-3d-models.zip)　·　[山河入境 · Explore China in 3D](https://ironadd.github.io/)

乘索道、登 999 级台阶穿过天门洞，俯看玻璃栈道和通天大道。<br>
[Take the cable car](https://ironadd.github.io/tianmenshan-3d/#cable/walk/4/0) to the foot of the 999 steps leading through Tianmen Cave. Continue to the glass walkway or follow the 99 bends of the mountain road.

[![天门洞开，使用项目的 Blender 场景渲染](docs/preview.jpg)](https://ironadd.github.io/tianmenshan-3d/)

从 [天门洞快线](https://ironadd.github.io/tianmenshan-3d/#cable/walk/4/0) 下站乘缆车上山，走完九百九十九级台阶，穿过南北通透的石灰岩洞。继续向上，可经七段穿山扶梯抵达山顶，再到[玻璃栈道](https://ironadd.github.io/tianmenshan-3d/#glass)低头看脚下的断崖。另有一条独立的[通天大道](https://ironadd.github.io/tianmenshan-3d/#ribbon/walk/6/0)沿公路爬升。

## 如何游览

- **自由观景**　从底栏的 24 个机位中选景，拖动旋转，滚轮或双指缩放。左右方向键切换景点，H 收起界面。点「巡游」可连续游览。
- **乘缆车**　点「乘缆车」自动进入上行观景舱。沿途可暂停、拖动环顾或跳转至任一索塔。动画速度为观景需要加快。
- **徒步**　用 W 和 S 或长按屏幕箭头前进、后退，A 和 D 横移，Shift 加速，Esc 退出。通过路线图、站点菜单或高程图定位。链接会记录机位、线路与米数。
- **光照与天气**　切换日出、晴昼、晚霞、月夜，调节云量、积雪、画质和动画。风声与脚步声由浏览器本地生成，默认静音。

| 模型线路 | 沿途景点 | 场景里程 |
| --- | --- | ---: |
| 全程 | 快线下站、天门洞、云梦仙顶、玻璃栈道、鬼谷天堑、天门山寺 | 5,435 m |
| 上天梯 | 快线上站、牌楼、五座休息台、天门槛、南洞口 | 686 m |
| 山腹与山顶 | 七段扶梯、云梦仙顶、凌霄台 | 1,050 m |
| 缆车 | 快线下站、十一座索塔、上站、天门洞广场 | 2,440 m |
| 西线 | 凌霄台、西线玻璃栈道、鬼谷栈道、索桥、天门山寺 | 1,461 m |
| 通天大道 | 九十九弯、山腰停车坪 | 10,770 m |

里程按三维模型的弧长计算，含各自的乘行段。线路之间有重叠。索道选取天门洞快线，未覆盖市区长索道。公路为独立的虚拟观景线，弯位与路基依地形重新设计。请勿用场景中的路网、通行方式或海拔安排实际行程。

## 制作方法与范围

北纬 29.05072°、东经 110.48304° 附近为中心。单位为米，X 向东，Z 向南，Y 向上，局部零高程对应海拔约 1,260 米。`public/terrain.bin` 来自 Copernicus DEM GLO-30，覆盖约 36.864 公里见方。网格 1537 × 1537，重采样间距 24 米，小端有符号 16 位，单位为 0.25 米。重采样间距与源数据精度不同。

- `src/limestone.js` 将前后两面山壁和洞内轮廓拼成贯通拱门。洞口按高约 131.5 米、最宽约 57 米、深约 60 米的公开资料定尺度。
- `src/plan.js` 与 `src/architecture.js` 从同一组路径生成踏步、栏杆、悬廊和索桥。通天大道通过 142 个控制点塑形，依据曲率标注 99 个弯位，`src/height.js` 按相邻路段坡度拟合山坡。
- `src/cable.js` 让吊厢与缆索共用各档距的垂度曲线。`src/flora.js` 与 `src/canopy.js` 将树干、枝尖和实体树冠布置到坡面与岩缝。

本项目经 AI 辅助编程和建模。近景岩壁、林木、建筑、路网、索道与灯光由代码生成，部分地形按游览需要调整。站房、扶梯和山寺为艺术化重建，无独立实测精度保证。模型只用于观赏、创作与学习。

## 运行与导出

使用 Node.js 20 或更高版本。浏览器需支持 WebGL 2。项目自带数据，正常游览无需地图服务或密钥。

~~~sh
npm ci
npm run dev
~~~

~~~sh
npm test
npm run build
npm run export
blender -b --factory-startup -P tools/blender_scene.py -- --samples 32 --width 1600
~~~

- 构建结果在 `dist/`。测试核对踏步数、桥面长度、拱门贯通、线路里程、索舱跟随、横移净空和踏面支撑。
- `exports/tianmenshan-3d.glb` 内嵌机位及纹理，含约 6.144 公里见方的近景地形。导出时建议安装楷体或 Noto Serif CJK SC，以绘制匾额。GLB 保存静态吊厢和实体林冠。动态天气、环境声与乘行交互由网页提供。
- Blender 5.3 脚本补齐外围山脊、灯光和云海，在 `exports/` 生成同名 `.blend` 与 `.jpg`。可用 `--glb` 指定输入、`--out` 指定输出目录，默认相机为「天门洞开」。

如需从 [Copernicus DEM 开放数据](https://registry.opendata.aws/copernicus-dem/) 重新生成地形、阴影与岩层纹理，请在项目根目录执行下列命令。

~~~sh
python -m pip install numpy pillow scipy
python tools/terrain.py
python tools/shade.py
python tools/stone.py
~~~

## 实景与资料

- 湖南省林业局的[天门山国家森林公园介绍](https://lyj.hunan.gov.cn/tslm_71206/slly/slgy/201512/t20151227_2587623.html)用于核对岩性、洞口尺度、上天梯及五处休息平台。
- 湖南省文化和旅游厅的[交通游线](https://whhlyt.hunan.gov.cn/whhlyt/wldh2022jt/202208/t20220823_27716284.html)提供快线索道与七段穿山扶梯的衔接顺序。湖南省人民政府的[天门山盘山公路资料](https://hunan.gov.cn/topic/rgzncy/rgznszxd/rgznzjjs/202609/t20260922_34069987.html)用于核对公路总长和弯道数量。
- 点位参照 Mapcarta 的[天门洞](https://mapcarta.com/N1746171462)、[洞前观景点](https://mapcarta.com/zh/N5521705221)和[鬼谷天堑](https://mapcarta.com/zh/N5504889829)，地图数据归 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)。
- Wikimedia Commons 实景照片用于观察[天门洞及山谷](https://commons.wikimedia.org/wiki/File:Tianmen_Mountain_Heaven_Gate_arch_Zhangjiajie.jpg)、[天梯正面与题刻](https://commons.wikimedia.org/wiki/File:Heaven%27s_Door_38315-Zhangjiajie_%2849046797748%29.jpg)、[盘山公路挡墙](https://commons.wikimedia.org/wiki/File:Winding_road,_Tianmen_Mountain.jpg)和[西线玻璃栈道钢框](https://commons.wikimedia.org/wiki/File:Tianmen_Mountain_38215-Zhangjiajie_%2848757755772%29.jpg)。各图署名和许可见原页面，项目未包含照片或由照片制成的贴图。

## 许可

原创代码和自制模型按 [MIT](LICENSE) 分发。Three.js 许可见 [THREE-LICENSE.txt](public/THREE-LICENSE.txt)。高程及其衍生地形另受 [Copernicus 数据条款](public/DATA.txt) 约束，分发含地形的模型时请保留完整声明。

produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.

## 下一站 · Where to next?

<table>
<tr>
<td align="center" width="33%"><a href="https://ironadd.github.io/zhangjiajie-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/zhangjiajie.webp" alt="张家界 · Zhangjiajie"><br><strong>张家界</strong><br><sub>Zhangjiajie</sub></a><br><a href="https://github.com/ironadd/zhangjiajie-3d">源码 · Code</a></td>
<td align="center" width="33%"><a href="https://ironadd.github.io/huashan-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/huashan.webp" alt="华山 · Mount Hua"><br><strong>华山</strong><br><sub>Mount Hua</sub></a><br><a href="https://github.com/ironadd/huashan-3d">源码 · Code</a></td>
<td align="center" width="33%"><a href="https://ironadd.github.io/fanjingshan-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/fanjingshan.webp" alt="梵净山 · Mount Fanjing"><br><strong>梵净山</strong><br><sub>Mount Fanjing</sub></a><br><a href="https://github.com/ironadd/fanjingshan-3d">源码 · Code</a></td>
</tr>
</table>

**[山河入境 · 数字中国 3D 山河](https://ironadd.github.io/)**　·　[查找游线 · Find a route](https://ironadd.github.io/#routes)　·　[系列索引 · All 35 projects](https://github.com/ironadd/ironadd.github.io)

---

**[访问统计说明 · Privacy](https://ironadd.github.io/privacy.html)**　官方演示页只按日期和项目汇总浏览次数，不设置统计 Cookie。自行部署的副本不会上报。

The official demo counts page views by day and project. No analytics cookies. Self-hosted copies do not report.
