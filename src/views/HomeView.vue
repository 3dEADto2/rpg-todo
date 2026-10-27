<script setup lang="ts">
import { Database } from './../managers/database';
import { inject, onMounted, ref } from 'vue';
import type { Player, Task, Inventory } from './../types';

import Modal from './../components/Modal.vue';
const modal = ref<InstanceType<typeof Modal> | null>(null);

const db = inject('db') as Database;

const player = ref<Player | undefined>();
const inventory = ref<Inventory | undefined>();
const tasks = ref<Task[] | undefined>();

onMounted(async () => {
  player.value = (await db.getPlayer())?.[0];
  tasks.value = await db.getTasks();

  if (player.value) {
    inventory.value = (await db.getInventories(player.value.id))?.[0];
  }
});
</script>

<template>
  <main>
  </main>
</template>
