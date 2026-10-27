<script setup lang="ts">
import { Database } from './../managers/database';
import { inject } from 'vue';

const db = inject('db') as Database;

const dummyTask = {
  id: '1',
  title: 'Dummy Task',
  text: 'This is a dummy task',
  status: false
}
</script>

<template>
  <main>
    <h4>home</h4>
    <button @click="db.addTask(dummyTask);">CLICKME</button>
  </main>
</template>
