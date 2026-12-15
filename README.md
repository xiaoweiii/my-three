# Three.js Lab

用 Vue 3、TypeScript、Vite 和 Three.js 构建的交互式画廊，包含 10 个场景。首页使用静态封面，进入示例后按需加载场景模块和本地素材。

## 本地运行

推荐使用 Node.js 22.12+ 或 24。项目使用 pnpm 10.33.2 管理依赖，浏览器需要支持 WebGL 2.0。

```sh
pnpm install
pnpm dev
```

打开终端显示的地址。项目使用哈希路由，支持直接刷新示例页。

- `pnpm typecheck` 用 `vue-tsc` 严格检查 TypeScript 源码、Vue 模板和 Vite 配置。
- `pnpm build` 先做类型检查，通过后再构建到 `dist/`。
- `pnpm preview` 预览构建结果。

## 场景与练习

进入场景后拖动旋转，使用滚轮或双指缩放。可以先暂停，再逐项切换顶部控件来比较渲染效果。

![第 03 到 10 个场景的实时渲染截图](docs/scenes.jpg)

| 路由 | 源码 | 可以尝试的操作 |
| --- | --- | --- |
| `/#/train` | [动车行驶](src/scenes/train/index.ts) | 切换写实与机械风，比较导入的 GLB 和程序化车体 |
| `/#/jet` | [战斗机飞行](src/scenes/jet/index.ts) | 在同一视角比较四种材质与环境光 |
| `/#/earth` | [蓝色星球](src/scenes/earth/index.ts) | 关掉自转，观察云层相对地表的运动，再切换夜灯和大气 |
| `/#/showroom` | [超跑展厅](src/scenes/showroom/index.ts) | 停下转台，换车漆，观察同一环境下的高光与反射，开合剪刀门 |
| `/#/galaxy` | [旋转银河](src/scenes/galaxy/index.ts) | 在两臂和六臂之间切换，查看顶点着色器如何重新分布同一批 145,000 个点 |
| `/#/neon-city` | [霓虹雨夜](src/scenes/neon-city/index.ts) | 分别关闭辉光和积水，对照后期处理与[路面反射](src/scenes/neon-city/street.ts) |
| `/#/domino` | [多米诺骨牌](src/scenes/domino/physics.ts) | 点击「推倒」，切换螺旋和折返。Rapier 按 1/90 秒固定步长模拟刚体碰撞 |
| `/#/ocean` | [海上日落](src/scenes/ocean/sky.glsl) | 调节风浪，对照顶点位移、水面法线和高光的变化 |
| `/#/music` | [音乐可视化](src/scenes/music/index.ts) | 点击「内置音乐」或导入本地音频，观察 [Web Audio 频谱](src/scenes/music/audio.ts) 如何驱动柱高 |
| `/#/black-hole` | [黑洞引力场](src/scenes/black-hole/lens.glsl) | 关掉引力透镜，比较吸积盘的形状。光路使用实时数值近似，仅作视觉演示 |

音乐场景默认静音预演。导入文件只在浏览器内解码，不会上传。音频会随播放器暂停、变速，离开时释放。多米诺用的 Rapier WebAssembly 由 Vite 单独打包，仅在这个示例中加载。

## 项目结构

```text
src/
├── main.ts            应用入口
├── router.ts          从示例清单生成路由和页面标题
├── demos.ts           示例信息和场景的动态导入
├── views/             画廊与场景页面
├── components/        WireKnot 等展示组件
├── composables/       画廊偏好、全屏、场景播放与切换
├── styles/            全局基础样式和各页面的局部样式
└── scenes/
    ├── types.ts       场景工厂和动画接口
    ├── styles.ts      四种场景风格、默认和回退选项
    ├── player.ts      渲染器、相机、帧循环与资源释放
    ├── shared/        素材加载、几何体、材质、天空与城市
    ├── train/         动车场景、车厢、轨道、山谷与湖面
    ├── jet/           飞行场景、飞机与云层
    └── 其他场景目录    与上表中的路由同名，各自通过 index.ts 导出场景工厂
```

[Viewer.vue](src/views/Viewer.vue) 把画布和示例传给 [useScenePlayer](src/composables/useScenePlayer.ts)。它在画布就绪后创建播放器，切换路由或离开页面时释放播放器。每个场景通过 [SceneFactory](src/scenes/types.ts) 提供初始视角和逐帧更新函数，可以独立于 Vue 编写。

## 动车与战斗机的四种风格

在示例页顶部切换写实、赛博朋克、机械和涂鸦。首次进入默认为写实，两个示例共用上次的选择。可以先暂停，再旋转或放大模型，切换时视角、动画时间和倍速都会保留。

![动车和战斗机在同一视角下的四种实时渲染效果](docs/styles.jpg)

### 写实模式的加载与渲染

![写实模式实机截图](docs/realistic.jpg)

模型、贴图和环境光均从 [public/assets](public/assets) 加载。查看[素材清单与许可](public/assets/CREDITS.md)可找到原作者、下载地址和处理方式。动车与战斗机的写实素材合计约 17 MiB，两个示例各自加载所需文件。初次加载失败时会切到机械风，点「写实」可重试。

- [shared/assets.ts](src/scenes/shared/assets.ts) 用 GLTFLoader 读取带 Meshopt 和 KTX2 压缩的 GLB。试着单独调整 `backgroundIntensity` 和 `environmentIntensity`，观察天空亮度和物体反光的差异。
- [train/index.ts](src/scenes/train/index.ts) 的 `importedCars` 把模型中的车头和客车节点编组成六节列车。[train/reflections.ts](src/scenes/train/reflections.ts) 用平面反射绘制湖面，波纹会扰动倒影。
- [jet/airplane.ts](src/scenes/jet/airplane.ts) 的 `importedJet` 设置模型朝向，`airshowPaint` 在原始材质上叠加条纹。[clouds.ts](src/scenes/jet/clouds.ts) 的 `sunsetCloud` 使用云层明度遮罩模拟逆光。
- [player.ts](src/scenes/player.ts) 在写实模式下启用阴影和 ACES 色调映射。切换风格时重用相机，释放旧场景使用的几何体、贴图与反射渲染目标。

### 其他三种风格的建模练习

1. 在 [train/carriage.ts](src/scenes/train/carriage.ts) 中找 `nose`。每个截面记录纵向位置、半宽、半高和中心高度。调整其中一组数值，观察灯带和玻璃怎样通过 `surface` 跟随外壳。
2. 在 [jet/airplane.ts](src/scenes/jet/airplane.ts) 中找 `wing`，查看翼面轮廓如何挤出厚度，再用顶点坐标计算贴图位置。两侧共用建模代码。
3. 在 [shared/finish.ts](src/scenes/shared/finish.ts) 中找 `finish`，调整 `roughness` 观察高光扩散，用 `metalness` 调节金属感。转动镜头，可以看到 `studio` 生成的环境贴图映在曲面上。
4. 在 [styles.ts](src/scenes/styles.ts) 中修改强调色。在 [shared/city.ts](src/scenes/shared/city.ts) 中调整窗格亮度，或在 [train/valley.ts](src/scenes/train/valley.ts) 中调整山脊高度和湖面波纹。

## 从哪里开始读

| 入口 | 可以尝试的改动 |
| --- | --- |
| [画廊](src/views/Gallery.vue) | 调整卡片布局，主题和视图偏好见 [useGalleryPreferences](src/composables/useGalleryPreferences.ts) |
| [示例清单](src/demos.ts) | 修改标题、描述和图标 |
| [示例页](src/views/Viewer.vue) | 调整播放控件，全屏行为见 [useFullscreen](src/composables/useFullscreen.ts) |
| [播放器](src/scenes/player.ts) | 调整相机、缩放范围和帧循环 |
| [动车轨道](src/scenes/train/track.ts) | 修改 `trackX` 的弯道幅度，观察车厢沿曲线转向。同步修改导数 `slope` |
| [飞行轨迹](src/scenes/jet/index.ts) | 修改 `bank` 的侧倾幅度和 `positionAt` 的飞行轨迹 |
| [建模工具](src/scenes/shared/shapes.ts) | 用 `shell` 连接截面，或用 `instances` 批量绘制重复物体 |

播放器调用 `update(seconds, delta, camera)`，累计时间和帧间隔均按倍速换算。场景通过 `actions` 声明专属按钮，可用 `render` 接管后期处理，用 `onRate` 同步播放速度，用 `dispose` 回收音频上下文和物理世界等额外资源。

## 新增一个旋转方块

1. 在 `src/scenes/cube/index.ts` 导出场景工厂。参数依次为场景、当前风格和渲染器。下面的方块只用到前两个参数。需要加载模型时，可以用异步工厂，参考[动车场景](src/scenes/train/index.ts)。

```ts
import * as THREE from 'three'
import type { SceneFactory } from '../types'

export const createScene: SceneFactory = (scene, style) => {
  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(4, 4, 4),
    new THREE.MeshBasicMaterial({ color: style.accent }),
  )
  scene.add(cube)
  return {
    eye: [8, 6, 10],
    target: [0, 0, 0],
    update(seconds) {
      cube.rotation.y = seconds
    },
  }
}
```

2. 在 `src/demos.ts` 从 `@lucide/vue` 导入 `Box`，并在 `demos` 数组末尾添加一项。

```ts
{
  id: 'cube',
  styles: true,
  title: '旋转方块',
  description: '切换风格，观察方块颜色的变化。',
  icon: Box,
  color: '#a38aff',
  load: () => import('./scenes/cube'),
}
```

3. 放入约 2:1 的横版封面 `public/covers/cube.jpg`。画廊和 `/#/cube` 路由会自动生成。
