<script setup lang="ts">
import { Database } from './../managers/database';
import { inject, onMounted, ref } from 'vue';
import type { Player, Task } from './../types';
import DateSelect from './../components/DateSelect.vue';
import Modal from './../components/Modal.vue';
const modal = ref<InstanceType<typeof Modal> | null>(null);

const db = inject('db') as Database;

const player = ref<Player | undefined>();
const tasks = ref<Task[] | undefined>();

onMounted(async () => {
  player.value = (await db.getPlayer())?.[0];
  tasks.value = await db.getTasks();
});

const dummyTasks = [{
  id: '1',
  title: 'Dummy Task',
  text: 'This is a dummy task',
  rating: 5,
  status: false
}, {
  id: '2',
  title: 'Dummy Task 2',
  text: 'This is a dummy task 2',
  rating: 3,
  status: false
}];

const today = new Date();
today.setHours(0, 0, 0, 0);

const dates = Array.from({ length: 7 }, (_, offset) => {
  const date = new Date(today);
  const daysFromMonday = (today.getDay() + 6) % 7;
  date.setDate(today.getDate() - daysFromMonday + offset);
  return date;
});

const dateFrom = dates[0];
const dateTo = dates[dates.length - 1];

function formatDate(date: Date) {
  return date.toLocaleDateString('de-DE');
}

function toDateInputValue(date: Date | undefined) {
  if (!date) return 'no valid date';

  return date.toLocaleDateString('en-CA');
}

function isBeforeToday(date: Date) {
  return date < today;
}

</script>

<template>
  <main class="flex">
    <div class="task-list w-[70%] m-5">
      <div v-for="date in dates" :key="date.getTime()">
        <h2 class="bg-box-dark text-gold rounded-sm px-4">{{ formatDate(date) }}</h2>
        <div v-for="task in dummyTasks" :key="task.id" class="flex items-center gap-2 px-2 has-checked:task-done">
          <input type="checkbox" :id="`task-${task.id}-${date.getTime()}`" v-model="task.status" class="checked:bg-blue-600 checked:border-blue-600" />
          <label :for="`task-${task.id}-${date.getTime()}`" class="mr-auto" :class="{ 'line-through': isBeforeToday(date) }">{{ task.title }}</label>
          <template v-for="i in task.rating">
            <span class="text-gold">★</span>
          </template>
          <template v-for="i in 5 - task.rating">
            <span class="text-text-primary">★</span>
          </template>
        </div>
      </div>
      <button @click="console.log('addTask')" class="bg-box-dark text-gold text-xl rounded-sm px-10 border border-gold mx-auto block">+</button>
    </div>

    <div class="w-[30%]">
      <button class="bg-box-dark text-gold text-xl rounded-sm border border-gold ml-auto m-2 block">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
          <path stroke-linecap="round" stroke-linejoin="round" d="m18.75 4.5-7.5 7.5 7.5 7.5m-6-15L5.25 12l7.5 7.5" />
        </svg>
      </button>

      <div class="flex items-center gap-2 w-full">
        <DateSelect :date="dateFrom"></DateSelect>
        <!-- <input type="date" :value="toDateInputValue(dateFrom)" class="w-30 text-center bg-box-dark text-white text-xl rounded-sm border border-gold m-2 block"/> -->
        <span class="text-primary-text text-3xl"> - </span>
        <DateSelect :date="dateTo"></DateSelect>
        <!-- <input type="date" :value="toDateInputValue(dateTo)" class="w-30 text-center bg-box-dark text-white text-xl rounded-sm border border-gold m-2 block"/> -->
      </div>

    </div>
  </main>
</template>
