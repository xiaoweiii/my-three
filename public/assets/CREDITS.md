# 场景素材清单

模型、环境光和通用贴图两节中的资源按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 发布。这里记录原作者、原始链接、文件用途和处理方式，便于替换和学习。许可只针对表中列出的资源。

## 模型

| 本地文件 | 原始资源 | 使用方式 |
| --- | --- | --- |
| `models/high-speed-train.glb` | tevy · [High-Speed Train](https://tevy.dev/models/high-speed-train) · [原始 GLB](https://tevy.dev/models/high-speed-train/v1/lod0.glb) | v1 LOD0 原件，含车头、客车和嵌入式贴图。运行时组合成六节列车，调整朝向、轮距和灯光。 |
| `models/stealth-fighter.glb` | tevy · [Stealth Fighter](https://tevy.dev/models/stealth-fighter) · [原始 GLB](https://tevy.dev/models/stealth-fighter/v1/lod0.glb) | v1 LOD0 原件，运行时隐藏停放姿态的起落架，增加航展涂装和翼尖光晕。 |
| `models/supercar.glb` | tevy · [Mid-Engine Supercar](https://tevy.dev/models/supercar) · [原始 GLB](https://tevy.dev/models/supercar/v2/lod0.glb) | v2 LOD0 原件，运行时修改车漆、车灯材质和左右车门的旋转。 |
| `textures/spruce.png` | tevy · [Norway Spruce](https://tevy.dev/models/norway-spruce) · [原始 GLB](https://tevy.dev/models/norway-spruce/v1/lod0.glb) | 从树模型正交渲染出的 256 × 512 透明贴图。用交叉平面和实例化绘制树林，项目不分发原始树模型。 |

## 环境光与贴图

Poly Haven 的资源遵循其[站点素材许可](https://polyhaven.com/license)。HDR 文件同时为天空背景和材质反射提供颜色与亮度。

| 本地文件 | 原始资源 | 作者 |
| --- | --- | --- |
| `hdr/kloofendal_48d_partly_cloudy_puresky_2k.hdr` | [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) | Greg Zaal、Jarod Guest |
| `hdr/qwantani_sunset_puresky_2k.hdr` | [Qwantani Sunset (Pure Sky)](https://polyhaven.com/a/qwantani_sunset_puresky) | Greg Zaal、Jarod Guest |
| `textures/concrete_*.jpg` | [Concrete Wall 007](https://polyhaven.com/a/concrete_wall_007)，1K 颜色、OpenGL 法线和粗糙度 | Charlotte Baglioni、Dario Barresi、Rico Cilliers |
| `textures/aerial_grass_rock.jpg` | [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock)，1K 颜色 | Rob Tuytel |
| `textures/gravel_stones.jpg` | [Gravel Stones](https://polyhaven.com/a/gravel_stones)，1K 颜色 | Amal Kumar |
| `textures/cloud03.jpg`、`cloud05.jpg`、`cloud06.jpg` | OpenGameArt · [Clouds with Transparency](https://opengameart.org/content/clouds-with-transparency)，取黑底 JPG 的 03、05、06，缩放到 768 像素作为透明度遮罩，颜色由着色器计算 | WickedInsignia |

## 地球影像

下列 NASA 影像单独列出，使用时请参考 [NASA 媒体使用指南](https://www.nasa.gov/nasa-brand-center/images-and-media/)。地球场景在着色器中混合不同年份的影像，云层、光照和自转均为演示效果。

| 本地文件 | 来源 | 原始文件 |
| --- | --- | --- |
| `earth/day.jpg` | NASA Earth Observatory · [The Blue Marble](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/) | `land_ocean_ice_2048.jpg` |
| `earth/clouds.jpg` | NASA Earth Observatory · [The Blue Marble](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/) | `cloud_combined_2048.jpg` |
| `earth/night.jpg` | NASA Earth Observatory / Joshua Stevens · [Earth at Night](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/)，Suomi NPP VIIRS 数据来自 NASA GSFC | `BlackMarble_2016_01deg.jpg` |

## 加载器、解码器与物理引擎

这些软件使用各自的许可证。Vite 从项目安装的 three 包中提取加载器和解码器，构建后由本站提供。

- [Three.js](https://github.com/mrdoob/three.js) · [MIT](licenses/three.txt)
- [meshoptimizer](https://github.com/zeux/meshoptimizer) · [MIT](licenses/meshoptimizer.txt)
- [Basis Universal](https://github.com/BinomialLLC/basis_universal) · [Apache 2.0](licenses/basis-universal.txt)
- [Rapier](https://github.com/dimforge/rapier) · [Apache 2.0](licenses/rapier.txt)

## 手势识别

- [Google AI Edge · MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js) 通过 `@mediapipe/tasks-vision` 引入浏览器运行时，见 [Apache 2.0 许可](licenses/mediapipe.txt)。运行时由 Vite 作为网站本地资源提供。
- `hands/hand_landmarker.task` 来自 Google 提供的 [Hand Landmarker 模型包](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task)，float16 版本 1。模型在用户开启摄像头后加载，运行于本地浏览器。
