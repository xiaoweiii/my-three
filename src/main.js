import { createApp } from 'vue'
import { createRouter, createWebHashHistory, RouterView } from 'vue-router'
import Gallery from './views/Gallery.vue'
import { demos } from './demos'
import './style.css'

const router = createRouter({
  history: createWebHashHistory(),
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
router.afterEach((to) => {
  document.title = (to.meta.title ?? '示例画廊') + ' · Three.js Lab'
})
createApp(RouterView).use(router).mount('#app')
