<script setup lang="ts">
import { Database } from './managers/database';
import { RouterLink, RouterView } from 'vue-router'
import { provide } from 'vue';

const db = new Database();

provide('db', db);
</script>

<template>
  <header class="hidden">
    <nav>
      <RouterLink to="/">Home</RouterLink>
    </nav>
  </header>

  <RouterView />
</template>
