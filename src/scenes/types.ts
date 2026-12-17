import type { PerspectiveCamera, Scene, Vector3Tuple, WebGLRenderer } from 'three'
import type { SceneStyle } from './styles'

export interface SceneAction {
  label: string
  color?: string
  active?: () => boolean
  run: (file?: File) => void | Promise<void>
  audioFile?: boolean
  resume?: boolean
}
export interface SceneState {
  eye: Vector3Tuple
  target: Vector3Tuple
  maxPolarAngle?: number
  minPolarAngle?: number
  distance?: [number, number]
  freeRotation?: boolean
  orbit?: () => boolean
  status?: () => string
  pad?: Set<string>
  actions?: SceneAction[]
  aces?: boolean
  shadows?: boolean
  update: (seconds: number, delta: number, camera: PerspectiveCamera) => void
  render?: (camera: PerspectiveCamera) => void
  onRate?: (rate: number) => void
  dispose?: () => void
}

export type SceneFactory = (
  scene: Scene,
  style: SceneStyle,
  renderer: WebGLRenderer,
  camera: PerspectiveCamera,
) => SceneState | Promise<SceneState>
