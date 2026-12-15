// 颜色以外，场景也会根据风格选择环境、灯光和涂装。
export const defaultStyle = { id: 'real', label: '写实', accent: '#fef2cb', secondary: '#7092bd' } as const
export const fallbackStyle = { id: 'metal', label: '机械', accent: '#ff6022', secondary: '#172237' } as const

export const styles = [
  defaultStyle,
  { id: 'neon', label: '赛博朋克', accent: '#32f6ff', secondary: '#ff318c' },
  fallbackStyle,
  { id: 'street', label: '涂鸦', accent: '#ffe500', secondary: '#ff1478' },
] as const

export type SceneStyle = (typeof styles)[number]
