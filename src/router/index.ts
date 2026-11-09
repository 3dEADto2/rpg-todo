import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
    },
    {
      path: '/task-demo',
      name: 'task-demo',
      component: () => import('../views/TaskDemo.vue'),
    },
    {
      path: '/player-demo',
      name: 'player-demo',
      component: () => import('../views/PlayerDemo.vue'),
    },
    {
      path: '/inventory-demo',
      name: 'inventory-demo',
      component: () => import('../views/InventoryDemo.vue'),
    },
    {
      path: '/dungeon-demo',
      name: 'dungeon-demo',
      component: () => import('../views/DungeonDemo.vue'),
    },
    {
      path: '/drag-and-drop-demo',
      name: 'drag-and-drop-demo',
      component: () => import('../views/DaDDemo.vue'),
    }
  ],
})

export default router
