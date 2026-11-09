<script setup lang="ts">
import { Database } from './../managers/database';
import { computed, inject, onMounted, reactive, ref, watch } from 'vue';
import { TaskDifficulty, type Item, type Player, type Task } from './../types';
import { Storage } from './../managers/storage';
import DateSelect from './../components/DateSelect.vue';
import Modal from './../components/Modal.vue';
import TaskEdit from './../components/TaskEdit.vue';
import DungeonAction from './../components/DungeonAction.vue';
import { ToastManager } from './../managers/toast';

const toast = (inject<() => ToastManager | undefined>('toast'))?.();

const db = inject('db') as Database;
const xpGoal = 100;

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
    const dungeonModalRef = ref<InstanceType<typeof Modal> | null>(null);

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

const xp = computed(() => player.value?.experience ?? 0);
const xpPercent = computed(() => Math.min(100, (xp.value / xpGoal) * 100));

const statLine = computed(() => {
  const stats = player.value?.stats;
  return [
    ['STR', stats?.str ?? 0],
    ['DEX', stats?.dex ?? 0],
    ['CON', stats?.con ?? 0],
    ['INT', stats?.int ?? 0],
  ] as const;
});

const inventorySlots = computed<(Item | null)[]>(() => {
  const owned = (player.value?.itemIds ?? [])
    .map((id) => Storage.items.find((item) => item.id === id))
    .filter((item): item is Item => Boolean(item));

  return Array.from({ length: 9 }, (_, index) => owned[index] ?? null);
});

async function resetCharacter() {
  const current = player.value;
  if (!current?.id) {
    toast?.addToast({
      id: '',
      title: 'No character to reset',
      type: 'info',
      message: '',
      duration: 2000,
    });
    return;
  }

  const ok = await db.deletePlayer(current.id);
  if (!ok) {
    toast?.addToast({
      id: '',
      title: 'Character reset failed',
      type: 'error',
      message: '',
      duration: 3000,
    });
    return;
  }

  player.value = undefined;
  toast?.addToast({
    id: '',
    title: 'Character reset',
    type: 'success',
    message: '',
    duration: 2000,
  });
}

function goToDungeon() {
  dungeonModalRef.value?.open();
}
</script>

<template>
  <Modal ref="modalRef">
    <TaskEdit @submit="taskEditSubmit" :task="taskRef" />
  </Modal>
  <Modal ref="dungeonModalRef">
    <DungeonAction :player="player" />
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

    <aside class="relative flex w-80 shrink-0 flex-col items-end gap-3 self-stretch overflow-hidden">
      <div class="flex w-full flex-col items-end gap-3" :inert="sideOpen">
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

        <div class="flex w-full flex-col gap-3">
          <div class="flex items-center justify-between gap-2">
            <DateSelect v-model="dateFrom" appearance="small" />
            <span class="text-2xl leading-none text-primary-text">-</span>
            <DateSelect v-model="dateTo" appearance="small" />
          </div>
        </div>
      </div>

      <div
        class="absolute inset-0 z-10 flex flex-col gap-3 overflow-y-auto rounded-md border border-gold bg-box-dark p-2 justify-between transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        :class="sideOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'"
        :inert="!sideOpen"
      >
        <button
        type="button"
        class="grid size-9 place-items-center rounded-md border border-gold bg-box-dark text-gold-highlight"
        :aria-expanded="sideOpen"
        aria-label="Toggle side panel"
        @click="sideOpen = !sideOpen"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="size-5 rotate-180">
            <path stroke-linecap="round" stroke-linejoin="round" d="m18.75 4.5-7.5 7.5 7.5 7.5m-6-15L5.25 12l7.5 7.5" />
          </svg>
        </button>
        <div class="relative aspect-square w-full shrink-0 overflow-hidden rounded-2xl bg-[#3e4650] shadow-[inset_0_0_0_3px_#2a2118 border border-gold">
          <svg class="absolute inset-0 size-full" viewBox="0 0 240 240" aria-hidden="true">
            <defs>
              <pattern id="side-stones" width="40" height="22" patternUnits="userSpaceOnUse">
                <rect width="40" height="22" fill="#4a5360" />
                <rect x="1" y="1" width="18" height="9" fill="#6a7382" />
                <rect x="21" y="1" width="18" height="9" fill="#5c6572" />
                <rect x="-8" y="12" width="18" height="9" fill="#636c7a" />
                <rect x="12" y="12" width="18" height="9" fill="#555e6c" />
                <rect x="32" y="12" width="18" height="9" fill="#707988" />
              </pattern>
            </defs>
            <rect width="240" height="240" fill="url(#side-stones)" />
            <path d="M68 240 V128 A52 64 0 0 1 172 128 V240 Z" fill="#16110e" />
            <path d="M78 240 V136 A42 52 0 0 1 162 136 V240" fill="none" stroke="#2c333c" stroke-width="8" />
            <rect x="96" y="150" width="48" height="90" fill="#6b3a22" />
            <rect x="100" y="154" width="12" height="86" fill="#8a4e2e" />
            <rect x="114" y="154" width="12" height="86" fill="#7a4328" />
            <rect x="128" y="154" width="12" height="86" fill="#935533" />
            <circle cx="134" cy="196" r="2.5" fill="#e0a922" />
            <rect x="54" y="124" width="5" height="18" rx="1" fill="#5a331c" />
            <rect x="181" y="124" width="5" height="18" rx="1" fill="#5a331c" />
            <ellipse cx="56.5" cy="118" rx="6" ry="9" fill="#ffb03a" />
            <ellipse cx="56.5" cy="120" rx="2.5" ry="5" fill="#ffe7a3" />
            <ellipse cx="183.5" cy="118" rx="6" ry="9" fill="#ffb03a" />
            <ellipse cx="183.5" cy="120" rx="2.5" ry="5" fill="#ffe7a3" />
            <path d="M4 4 L34 4 L4 36" fill="none" stroke="#d9d3c7" stroke-width="0.7" />
            <path d="M4 14 L22 4 M4 24 L12 4 M14 28 L4 8" fill="none" stroke="#d9d3c7" stroke-width="0.5" />
            <path d="M236 4 L206 4 L236 36" fill="none" stroke="#d9d3c7" stroke-width="0.7" />
            <path d="M236 14 L218 4 M236 24 L228 4 M226 28 L236 8" fill="none" stroke="#d9d3c7" stroke-width="0.5" />
            <path d="M46 28 C58 62 38 88 52 122" fill="none" stroke="#3d6b3a" stroke-width="2" />
            <path d="M194 24 C180 60 202 92 184 126" fill="none" stroke="#3d6b3a" stroke-width="2" />
          </svg>
          <svg class="absolute bottom-12 left-1/2 h-28 w-auto animate-hop" viewBox="0 0 80 110" aria-hidden="true">
            <circle cx="40" cy="14" r="9" fill="none" stroke="#f4efe6" stroke-width="3" />
            <path d="M40 23 V58 M40 34 L16 22 M40 34 L64 24 M40 58 L24 92 M40 58 L58 90" fill="none" stroke="#f4efe6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <button type="button" class="absolute top-2 left-2 z-10 rounded-sm bg-[#3a2418]/85 px-1.5 py-1 text-[0.62rem] leading-none text-box-light" @click="resetCharacter">
            Reset Character
          </button>
          <button type="button" class="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-sm bg-[#8d2c22] px-2 py-1 text-center text-[0.68rem] leading-tight text-box-light" @click="goToDungeon">
            Go to Dungeon<br>(Floor: 1)
          </button>
        </div>

        <div class="flex items-center gap-2 px-0.5">
          <div class="h-3 flex-1 overflow-hidden rounded-sm bg-wood border border-gold">
            <div class="h-full border bg-petrol" :style="{ width: `${xpPercent}%` }"></div>
          </div>
          <span class="shrink-0 text-xs text-box-light">XP: {{ xp }}/{{ xpGoal }}</span>
        </div>

        <div class="flex justify-between px-0.5 text-xs font-semibold tracking-wide text-box-light">
          <span v-for="[label, value] in statLine" :key="label">{{ label }}: {{ value }}</span>
        </div>

        <div class="grid grid-cols-3 gap-2">
          <div
            v-for="(item, index) in inventorySlots"
            :key="index"
            class="grid aspect-square place-items-center rounded-md border border-gold bg-[#24180f]"
            :title="item?.name"
          >
            <svg v-if="item?.type === 'weapon'" viewBox="0 0 24 24" class="size-8 text-[#f4efe6]" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
              <path stroke-linecap="round" d="M9 21 L15 9" />
              <path fill="currentColor" stroke="none" d="M7 11 L14 6 L19 10 L12 15 Z" />
            </svg>
            <svg v-else-if="item?.type === 'shield'" viewBox="0 0 24 24" class="size-8 text-[#f4efe6]" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
              <path stroke-linejoin="round" d="M12 3 L19 6 V12 C19 16.5 16 19.5 12 21 C8 19.5 5 16.5 5 12 V6 Z" />
            </svg>
            <svg v-else-if="item?.type === 'armor'" viewBox="0 0 24 24" class="size-8 text-[#f4efe6]" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
              <path stroke-linejoin="round" d="M8 4 L12 7 L16 4 L19 8 V14 L12 20 L5 14 V8 Z" />
            </svg>
            <svg v-else-if="item" viewBox="0 0 24 24" class="size-8 text-[#f4efe6]" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
              <path stroke-linejoin="round" d="M12 3 L20 10 L12 21 L4 10 Z" />
              <path d="M4 10 H20 M8.5 10 L12 3 L15.5 10 L12 21" />
            </svg>
          </div>
        </div>
      </div>

    </aside>
  </main>
</template>
