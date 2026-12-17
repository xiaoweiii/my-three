import { createRouter, createWebHashHistory } from 'vue-router'
import Gallery from './views/Gallery.vue'
import { demos } from './demos'

const scrollPositions = new Map<string, number>()
export const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior(to, from, saved) {
    if (saved) return saved
    return { top: from.meta.catalog === to.path ? (scrollPositions.get(to.path) ?? 0) : 0 }
  },
  routes: [
    { path: '/', component: Gallery, props: { play: false }, meta: { title: '示例画廊' } },
    { path: '/play', component: Gallery, props: { play: true }, meta: { title: '互动乐园' } },
    ...demos.map((demo) => ({
      path: '/' + demo.id,
      component: () => import('./views/Viewer.vue'),
      props: { demo },
      meta: { title: demo.title, catalog: demo.game ? '/play' : '/' },
    })),
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
router.beforeEach((to, from) => {
  if (to.meta.catalog === from.path) scrollPositions.set(from.path, window.scrollY)
})
router.afterEach((to) => {
  document.title = (to.meta.title ?? '示例画廊') + ' · Three.js Lab'
})
