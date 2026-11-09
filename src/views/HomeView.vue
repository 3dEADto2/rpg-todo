<script setup lang="ts">
import { Database } from './../managers/database';
import { computed, inject, onMounted, reactive, ref, watch } from 'vue';
import { TaskDifficulty, type Player, type Task } from './../types';
import DateSelect from './../components/DateSelect.vue';
import Modal from './../components/Modal.vue';
import TaskEdit from './../components/TaskEdit.vue';
import { ToastManager } from './../managers/toast';

const toast = (inject<() => ToastManager | undefined>('toast'))?.();

const db = inject('db') as Database;

const player = ref<Player | undefined>();
const tasks = ref<Task[] | undefined>();

onMounted(async () => {
  player.value = (await db.getPlayer())?.[0];
  tasks.value = await db.getTasks();
});

function utcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function utcDayFromLocal(date: Date) {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

const today = utcDayFromLocal(new Date());

const weekStart = new Date(today);
weekStart.setUTCDate(weekStart.getUTCDate() - ((today.getUTCDay() + 6) % 7));

const weekEnd = new Date(weekStart);
weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);

const dateFrom = ref<Date | null>(weekStart);
const dateTo = ref<Date | null>(weekEnd);
const sideOpen = ref(true);

const dates = computed(() => {
  if (!dateFrom.value || !dateTo.value) return [];

  const start = utcDay(dateFrom.value);
  const end = utcDay(dateTo.value);
  const last = end < start ? start : end;
  const days: Date[] = [];
  const cursor = new Date(start);

  while (cursor.getTime() <= last.getTime() && days.length < 14) {
    days.push(new Date(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return days;
});


function formatWeekday(date: Date) {
  return date.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
}

function formatDate(date: Date) {
  return date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
}

function isBeforeToday(date: Date) {
  return date.getTime() < today.getTime();
}

function isMissed(date: Date, task: Task) {
  return isBeforeToday(date) && !task.status;
}

function toggleTask(task: Task) {
  task.status = !task.status;
}

    const tasksRef = ref<Task[]>([]);
    const taskRef = ref<Task | undefined>(undefined);

    const modalRef = ref<InstanceType<typeof Modal> | null>(null);

    const taskEditSubmit = async (result: any) => {
        if (!result.success) {
            toast?.addToast({
                id: '',
                title: `Task ${result.type} failed`,
                type: 'error',
                message: `Failed to ${result.type} the task with id: ${result.task?.id ?? result.taskId ?? 'NO ID'}`,
                duration: 3000
            });
            return;
        }

        modalRef?.value?.close();
        tasksRef.value = await db?.getTasks() ?? [];
        taskRef.value = undefined;

        toast?.addToast({
            id: '',
            title: `Task ${result.type} succeeded`,
            type: 'success',
            message: '',
            duration: 2000
        });
    }

    onMounted(async() => {
        tasksRef.value = await db?.getTasks() ?? [];
    })

function tasksForDate(date: Date) {
  const key = date.getTime();
  return tasksRef.value.filter((task) => {
    const due = task.dueDate instanceof Date ? task.dueDate : new Date(task.dueDate);
    return utcDay(due).getTime() === key;
  });
}

function openTask(task: Task) {
  taskRef.value = task;
  modalRef.value?.open();
}
</script>

<template>
  <Modal ref="modalRef">
    <TaskEdit @submit="taskEditSubmit" :task="taskRef" />
  </Modal>
  <main class="flex min-h-0 flex-1 items-start gap-6 px-4 py-3">
    <section class="min-w-0 flex-1 overflow-y-auto pr-1">
      <div v-for="date in dates" :key="date.getTime()" class="mb-2">
        <h2 class="rounded-md bg-box-dark px-3 py-1 text-lg font-semibold text-gold-highlight">
          {{ formatWeekday(date) }} {{ formatDate(date) }}
        </h2>
        <div
          v-for="task in tasksForDate(date)"
          :key="task.id"
          class="flex cursor-pointer items-center gap-2 px-2 py-0.5 text-primary-text"
          :class="{ 'task-done': task.status }"
          @click="openTask(task)"
        >
          <button type="button" class="w-5 text-center text-lg leading-none font-bold" @click.stop="toggleTask(task)">
            {{ task.status ? '✓' : isBeforeToday(date) ? '✕' : '●' }}
          </button>
          <span class="mr-auto" :class="{ 'line-through': isMissed(date, task) }">{{ task.title }}</span>
          <span class="flex tracking-tight">
            <span v-for="star in 5" :key="star" :class="star <= task.difficulty + 1 ? 'text-gold-highlight' : 'text-primary-text'">★</span>
          </span>
        </div>
      </div>
      <button type="button" @click="modalRef?.open()" class="mx-auto mt-3 block rounded-md border border-gold bg-box-dark px-10 py-1 text-xl leading-none text-gold-highlight">+</button>
    </section>

    <aside class="flex w-80 shrink-0 flex-col items-end gap-3">
      <button
        type="button"
        class="grid size-9 place-items-center rounded-md border border-gold bg-box-dark text-gold-highlight"
        :aria-expanded="sideOpen"
        aria-label="Toggle side panel"
        @click="sideOpen = !sideOpen"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="size-5">
          <path stroke-linecap="round" stroke-linejoin="round" d="m18.75 4.5-7.5 7.5 7.5 7.5m-6-15L5.25 12l7.5 7.5" />
        </svg>
      </button>

      <div v-show="sideOpen" class="flex w-full flex-col gap-3">
        <div class="flex items-center justify-between gap-2">
          <DateSelect v-model="dateFrom" appearance="banner" />
          <span class="text-2xl leading-none text-primary-text">-</span>
          <DateSelect v-model="dateTo" appearance="banner" />
        </div>

        <div class="relative h-46 overflow-hidden rounded-[0.8rem] bg-[#4a2c22] shadow-[inset_0_0_0_1px_rgb(90_50_30/0.35)]">
          <svg class="absolute inset-x-0 top-0 h-[68%] w-full" viewBox="0 0 320 120" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <pattern id="home-bricks" width="64" height="32" patternUnits="userSpaceOnUse">
                <rect width="64" height="32" fill="#5a3428" />
                <rect x="2" y="2" width="28" height="13" fill="#8a5340" />
                <rect x="34" y="2" width="28" height="13" fill="#734633" />
                <rect x="-14" y="17" width="28" height="13" fill="#7d4c38" />
                <rect x="18" y="17" width="28" height="13" fill="#67402f" />
                <rect x="50" y="17" width="28" height="13" fill="#915843" />
              </pattern>
            </defs>
            <rect width="320" height="120" fill="url(#home-bricks)" />
          </svg>
          <div class="absolute inset-x-0 bottom-0 h-2/5 bg-[linear-gradient(180deg,rgb(0_0_0/0.35),transparent_18%),repeating-linear-gradient(#c4a27a_0_18px,#3a291c_18px_21px,#8d6b4a_21px_40px,#2c1d13_40px_43px),linear-gradient(#b08a62,#5a4030)]"></div>
          <svg class="absolute bottom-[1.35rem] left-1/2 h-auto w-18 -translate-x-1/2 animate-hop" viewBox="0 0 80 110" aria-hidden="true">
            <circle cx="40" cy="14" r="9" fill="none" stroke="#f4efe6" stroke-width="3" />
            <path d="M40 23 V58 M40 34 L16 22 M40 34 L64 24 M40 58 L24 92 M40 58 L58 90" fill="none" stroke="#f4efe6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>
      </div>
    </aside>
  </main>
</template>
