import { TrainFront, Plane } from '@lucide/vue'

export const demos = [
  {
    id: 'train',
    title: '动车行驶',
    description: '沿高架铁轨穿行，切换霓虹都市与雪山湖景。',
    icon: TrainFront,
    color: '#65b4ff',
    load: () => import('./scenes/train'),
  },
  {
    id: 'jet',
    title: '战斗机飞行',
    description: '跟随战斗机飞越城市天际线与晚霞云海。',
    icon: Plane,
    color: '#ba95ff',
    load: () => import('./scenes/jet'),
  },
]
