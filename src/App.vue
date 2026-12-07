<script setup lang="ts">
import { Database } from './managers/database';
import { RouterLink, RouterView } from 'vue-router'
import { provide, ref, onMounted } from 'vue';
import Toast from './components/Toast.vue';

const db = new Database();

provide('db', db);

const dbReady = ref(false);

const toastRef = ref<InstanceType<typeof Toast> | null>(null);

provide('toast', () => toastRef?.value?.toastManager);

onMounted(async () => {
  dbReady.value = await db.ready;
});
</script>

<template>
  <Toast ref="toastRef" />
  <template v-if="dbReady && toastRef">
    <header>
      <nav class="flex gap-3 hidden">
        <RouterLink to="/">Home</RouterLink>
        <RouterLink to="/task-demo">Task Demo</RouterLink>
        <RouterLink to="/player-demo">Player Demo</RouterLink>
        <RouterLink to="/inventory-demo">Inventory Demo</RouterLink>
        <RouterLink to="/dungeon-demo">Dungeon Demo</RouterLink>
        <RouterLink to="/drag-and-drop-demo">Drag And Drop Demo</RouterLink>
      </nav>  
    </header>

    <RouterView />
  </template>
</template>
