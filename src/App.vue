<script setup lang="ts">
import { Database } from './managers/database';
import { RouterLink, RouterView } from 'vue-router'
import { provide, ref, onMounted } from 'vue';

const db = new Database();

provide('db', db);

const dbReady = ref(false);

onMounted(async () => {
  dbReady.value = await db.ready;
});
</script>

<template>
  <template v-if="dbReady">
    <header class="hidden">
      <nav>
        <RouterLink to="/">Home</RouterLink>
      </nav>
    </header>

    <RouterView />
  </template>
</template>
