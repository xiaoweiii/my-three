import { createRouter, createWebHashHistory } from 'vue-router'
import Gallery from './views/Gallery.vue'
import { demos } from './demos'

let galleryTop = 0
export const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior(to, _from, saved) {
    return saved ?? { top: to.path === '/' ? galleryTop : 0 }
  },
  routes: [
    { path: '/', component: Gallery },
    ...demos.map((demo) => ({
      path: '/' + demo.id,
      component: () => import('./views/Viewer.vue'),
      props: { demo },
      meta: { title: demo.title },
    })),
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
router.beforeEach((_, from) => {
  if (from.path === '/') galleryTop = window.scrollY
})
router.afterEach((to) => {
  document.title = (to.meta.title ?? '示例画廊') + ' · Three.js Lab'
})
