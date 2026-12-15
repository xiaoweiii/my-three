# Three.js Lab

Vue 3、Vite 和 Three.js 写的交互式场景画廊。写实模式加载随项目提供的 GLB 模型、PBR 贴图和 HDR 环境光，其他三种风格采用程序化建模。首页只显示静态概念图，进入示例后按需加载资源。

## 本地运行

推荐使用 Node.js 22.12+ 或 24。项目使用 pnpm 10.33.2 管理依赖，浏览器需要支持 WebGL 2.0。

```sh
pnpm install
pnpm dev
```

打开终端显示的地址。用 `pnpm build` 构建到 `dist/`，用 `pnpm preview` 预览构建结果。项目使用哈希路由，支持直接刷新示例页。

## 比较四种风格

在示例页顶部切换写实、赛博朋克、机械和涂鸦。首次进入默认为写实，两个示例共用上次的选择。可以先暂停，再旋转或放大模型，切换时视角、动画时间和倍速都会保留。

![动车和战斗机在同一视角下的四种实时渲染效果](docs/styles.jpg)

### 写实模式的加载与渲染

![写实模式实机截图](docs/realistic.jpg)

模型、贴图和环境光均从 [public/assets](public/assets) 加载。查看[素材清单与许可](public/assets/CREDITS.md)可找到原作者、下载地址和处理方式。写实素材约 17 MiB，两个示例各自加载所需文件。初次加载失败时会切到机械风，点「写实」可重试。

- [assets.js](src/scenes/assets.js) 用 GLTFLoader 读取带 Meshopt 和 KTX2 压缩的 GLB。试着单独调整 `backgroundIntensity` 和 `environmentIntensity`，观察天空亮度和物体反光的差异。
- [train.js](src/scenes/train.js) 的 `importedCars` 把模型中的车头和客车节点编组成六节列车。[reflections.js](src/scenes/reflections.js) 用平面反射绘制湖面，波纹会扰动倒影。
- [jet.js](src/scenes/jet.js) 的 `importedJet` 设置模型朝向，`airshowPaint` 在原始材质上叠加条纹，`sunsetCloud` 使用云层明度遮罩模拟逆光。
- [player.js](src/scenes/player.js) 在写实模式下启用阴影和 ACES 色调映射。切换风格时重用相机，释放旧场景使用的几何体、贴图与反射渲染目标。

### 其他三种风格的建模练习

1. 在 [carriage.js](src/scenes/carriage.js) 中找 `nose`。每个截面记录纵向位置、半宽、半高和中心高度。调整其中一组数值，观察灯带和玻璃怎样通过 `surface` 跟随外壳。
2. 在 [jet.js](src/scenes/jet.js) 中找 `wing`，查看翼面轮廓如何挤出厚度，再用顶点坐标计算贴图位置。两侧共用建模代码。
3. 在 [finish.js](src/scenes/finish.js) 中找 `finish`，调整 `roughness` 观察高光扩散，用 `metalness` 调节金属感。转动镜头，可以看到 `studio` 生成的环境贴图映在曲面上。
4. 在 [styles.js](src/scenes/styles.js) 中修改强调色。在 [city.js](src/scenes/city.js) 中调整窗格亮度，或在 [valley.js](src/scenes/valley.js) 中调整山脊高度和湖面波纹。

## 从哪里开始读

| 入口 | 可以尝试的改动 |
| --- | --- |
| [画廊](src/views/Gallery.vue) | 切换视图、调整卡片信息 |
| [示例清单](src/demos.js) | 修改标题、描述和图标 |
| [播放器](src/scenes/player.js) | 调整相机、缩放范围和帧循环 |
| [动车](src/scenes/train.js) | 修改 `trackX` 的弯道幅度，观察车厢沿曲线转向。同步修改导数 `slope` |
| [战斗机](src/scenes/jet.js) | 修改 `bank` 的侧倾幅度和 `positionAt` 的飞行轨迹 |
| [建模工具](src/scenes/shapes.js) | 用 `shell` 连接截面，或用 `instances` 批量绘制重复物体 |

示例里可以拖动旋转、滚轮或双指缩放。暂停后仍能转动视角。播放器用经过倍速调整的累计秒数驱动动画。

## 新增一个旋转方块

1. 在 `src/scenes/cube.js` 导出场景工厂。第二个参数 `style` 是当前风格，切换时播放器会重建场景并释放旧资源。

```js
import * as THREE from 'three'

export function createScene(scene, style) {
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

2. 在 `src/demos.js` 从 `@lucide/vue` 导入 `Box`，并在 `demos` 数组末尾添加一项。

```js
{
  id: 'cube',
  title: '旋转方块',
  description: '切换风格，观察方块颜色的变化。',
  icon: Box,
  color: '#a38aff',
  load: () => import('./scenes/cube'),
}
```

3. 放入约 2:1 的横版封面 `public/covers/cube.jpg`。画廊和 `/#/cube` 路由会自动生成。
