import {
  TrainFront,
  Plane,
  Earth,
  Car,
  Orbit,
  Building2,
  Dices,
  Waves,
  AudioLines,
  Eclipse,
  type LucideIcon,
} from '@lucide/vue'
import type { SceneFactory } from './scenes/types'

export interface Demo {
  styles?: boolean
  hint?: string
  id: string
  title: string
  description: string
  icon: LucideIcon
  color: string
  load: () => Promise<{ createScene: SceneFactory }>
}

export const demos: Demo[] = [
  {
    styles: true,
    id: 'train',
    title: '动车行驶',
    description: '沿高架穿行于霓虹都市和雪山湖景。',
    icon: TrainFront,
    color: '#65b4ff',
    load: () => import('./scenes/train'),
  },
  {
    styles: true,
    id: 'jet',
    title: '战斗机飞行',
    description: '飞越城市天际线与晚霞云海。',
    icon: Plane,
    color: '#ba95ff',
    load: () => import('./scenes/jet'),
  },
  {
    id: 'earth',
    title: '蓝色星球',
    description: '穿越晨昏线，观察云层与城市夜灯。',
    icon: Earth,
    color: '#5cbcff',
    load: () => import('./scenes/earth'),
  },
  {
    id: 'showroom',
    title: '超跑展厅',
    description: '切换车漆，打开剪刀门和车灯。',
    icon: Car,
    color: '#ff8a45',
    load: () => import('./scenes/showroom'),
  },
  {
    id: 'galaxy',
    title: '旋转银河',
    description: '改变旋臂数量和星尘色彩。',
    icon: Orbit,
    color: '#c595ff',
    load: () => import('./scenes/galaxy'),
  },
  {
    id: 'neon-city',
    title: '霓虹雨夜',
    description: '漫游雨巷，观察霓虹辉光与路面倒影。',
    icon: Building2,
    color: '#f968b9',
    load: () => import('./scenes/neon-city'),
  },
  {
    id: 'domino',
    title: '多米诺骨牌',
    description: '推倒第一块，追踪连锁碰撞。',
    icon: Dices,
    color: '#40d9bc',
    hint: '点击推倒或重排 · 拖动旋转视角',
    load: () => import('./scenes/domino'),
  },
  {
    id: 'ocean',
    title: '海上日落',
    description: '调节风浪，看帆船在落日余晖里起伏。',
    icon: Waves,
    color: '#ffaf65',
    load: () => import('./scenes/ocean'),
  },
  {
    id: 'music',
    title: '音乐可视化',
    description: '播放内置节拍，或导入自己的音乐。',
    icon: AudioLines,
    color: '#ea87ff',
    hint: '点击播放音乐 · 本地音频仅在浏览器解析',
    load: () => import('./scenes/music'),
  },
  {
    id: 'black-hole',
    title: '黑洞引力场',
    description: '开关引力透镜，观察吸积盘的光路。',
    icon: Eclipse,
    color: '#ff9960',
    load: () => import('./scenes/black-hole'),
  },
]
