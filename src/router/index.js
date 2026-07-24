import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
    meta: { title: 'Home' }
  },
  {
    path: '/comics',
    name: 'comics',
    component: () => import('@/views/ComicsView.vue'),
    meta: { title: 'Comics' }
  },
  {
    path: '/comics/:slug',
    name: 'comic-detail',
    component: () => import('@/views/ComicDetailView.vue'),
    meta: { title: 'Comic' }
  },
  {
    path: '/videos',
    name: 'videos',
    component: () => import('@/views/VideosView.vue'),
    meta: { title: 'Videos' }
  },
  {
    path: '/videos/:slug',
    name: 'video-detail',
    component: () => import('@/views/VideoDetailView.vue'),
    meta: { title: 'Video' }
  },
  {
    path: '/blog',
    name: 'blog',
    component: () => import('@/views/BlogView.vue'),
    meta: { title: 'Blog' }
  },
  {
    path: '/blog/:slug',
    name: 'blog-detail',
    component: () => import('@/views/BlogDetailView.vue'),
    meta: { title: 'Blog Post' }
  },
  {
    path: '/subscribe',
    name: 'subscribe',
    component: () => import('@/views/SubscribeView.vue'),
    meta: { title: 'Subscribe' }
  },
  {
    path: '/unsubscribe',
    name: 'unsubscribe',
    component: () => import('@/views/UnsubscribeView.vue'),
    meta: { title: 'Unsubscribe' }
  },
  {
    path: '/shop',
    name: 'shop',
    component: () => import('@/views/ShopView.vue'),
    meta: { title: 'Shop' }
  },
  {
    path: '/admin',
    name: 'admin',
    component: () => import('@/views/admin/AdminView.vue'),
    meta: { title: 'Admin', requiresAuth: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  document.title = to.meta.title ? `${to.meta.title} | Prehistoric Sock Squirrel` : 'Prehistoric Sock Squirrel'
  next()
})

export default router
