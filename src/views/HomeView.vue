<script setup lang="ts">
import { Database } from './../managers/database';
import { inject } from 'vue';

const dates = ['Monday 26.10.2026', 'Tuesday 27.10.2026', 'Wednesday 28.10.2026', 'Thursday 29.10.2026', 'Friday 30.10.2026', 'Saturday 31.10.2026', 'Sunday 01.11.2026'];

const db = inject('db') as Database;

const dummyTasks = [{
  id: '1',
  title: 'Dummy Task',
  text: 'This is a dummy task',
  status: false
}, {
  id: '2',
  title: 'Dummy Task 2',
  text: 'This is a dummy task 2',
  status: false
}];
</script>

<template>
  <main>
    <div class="task-list w-[70%] m-5">
      <div v-for="date in dates">
        <h2 class="bg-box-dark text-gold rounded-sm px-4">{{ date }}</h2>
        <div v-for="task in dummyTasks" class="flex items-center gap-2 has-[:checked]:bg-done">
          <input type="checkbox" id="task-{{ task.id }}" v-model="task.status" />
          <label for="task-{{ task.id }}" class="">{{ task.title }}</label>
        </div>
      </div>
    </div>
    <h4>home</h4>
    <button @click="db.addTask(dummyTask);">CLICKME</button>
  </main>
</template>
