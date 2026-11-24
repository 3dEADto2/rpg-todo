<script setup lang="ts">
import { Database } from './../managers/database';
import { computed, inject, onMounted, reactive, ref, watch, type ComputedRef, toRaw } from 'vue';
import { TaskDifficulty, type Item, type Player, type Task } from './../types';
import { Storage } from './../managers/storage';
import DateSelect from './../components/DateSelect.vue';
import Modal from './../components/Modal.vue';
import TaskEdit from './../components/TaskEdit.vue';
import DungeonAction from './../components/DungeonAction.vue';
import { ToastManager } from './../managers/toast';
import DungeonBackground from './../svg/DungeonBackground.vue';
import PlayerModel from './../svg/PlayerModel.vue';

const toast = (inject<() => ToastManager | undefined>('toast'))?.();

const db = inject('db') as Database;
const xpGoal = 100;

const player = ref<Player | undefined>();
const tasks = ref<Task[] | undefined>();
const task = ref<Task | undefined>(undefined);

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

const dateFrom = ref<Date | undefined>();
const dateTo = ref<Date | undefined>();
const sideOpen = ref(false);
const dateFilterShown = ref(false);

const dates = computed(() => {
  if (!tasks.value) return [];

  return Array.from(tasks.value.reduce((acc, task) => {
    const taskDate = task.dueDate;

    if (dateFrom.value && taskDate < dateFrom.value) return acc;
    if (dateTo.value && taskDate > dateTo.value) return acc;

    const dateStr = taskDate.toDateString();
    const newDate = new Date(task.dueDate);
    acc.set(dateStr, {
      date: newDate,
      old: isBeforeToday(newDate)
    });
    return acc;
  }, new Map<string, { date: Date, old: boolean }>()).values()).sort((a, b) => a.date.getTime() - b.date.getTime());
});

watch(dates, (newDates) => {
  if (newDates === undefined || !newDates.length) return;

  dateFrom.value = newDates[0]?.date;
  dateTo.value = newDates[newDates.length - 1]?.date;
}, { once: true })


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

async function toggleTask(task: Task) {
  // TODO: exp gain logic
  task.status = !task.status;
  const response = await db?.addTasks([toRaw(task)]);

  if (!response) {
    toast?.addToast({
        id: '',
        title: 'Task Status Error',
        type: 'error',
        message: `Could not update status for task: ${task.title}`,
        duration: 3000
    });

    task.status = !task.status;
  }
}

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
    tasks.value = await db?.getTasks() ?? [];
    task.value = undefined;

    toast?.addToast({
        id: '',
        title: `Task ${result.type} succeeded`,
        type: 'success',
        message: '',
        duration: 2000
    });
}

onMounted(async() => {
    tasks.value = await db?.getTasks() ?? [];
})

function tasksForDate(date: Date) {
  const key = date.getTime();
  return tasks?.value?.filter((task) => {
    const due = task.dueDate instanceof Date ? task.dueDate : new Date(task.dueDate);
    return utcDay(due).getTime() === key;
  });
}

function openTask(input: Task) {
  task.value = input;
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
    <TaskEdit @submit="taskEditSubmit" :task="task" />
  </Modal>
  <Modal ref="dungeonModalRef">
    <DungeonAction :player="player" />
  </Modal>
  <main
    class="min-h-0 grow grid grid-cols-[2fr_1fr] grid-rows-[auto_1fr] overflow-hidden"
  >
    <div
      :class="{
        'col-end-3': !sideOpen,
        'col-end-2': sideOpen
      }"
      class="col-start-1 row-start-1 row-end-2 flex justify-between items-center border-b border-gold p-1"
    >
      <div class="flex gap-1 font-semibold">
        <h2 class="text-xl">TODAY: </h2>
        <h3 class="text-lg">{{ formatWeekday(today) }} {{ formatDate(today) }}</h3>
      </div>
      <div class="flex gap-1">
        <button type="button" @click="modalRef?.open()" class="size-9 cursor-pointer rounded-md border border-gold bg-box-dark text-xl leading-none text-gold-highlight">
          <font-awesome-icon :icon="['fas', 'plus']"></font-awesome-icon>
        </button>
        <div class="flex rounded-md h-9 min-w-9 border-gold bg-box-dark text-xl text-gold-highlight">
          <button type="button" @click="dateFilterShown = !dateFilterShown" class="size-9 cursor-pointer">
            <font-awesome-icon :icon="['fas', 'filter']"></font-awesome-icon>
          </button>
          <template v-if="dateFilterShown">
            <DateSelect v-model="dateFrom" appearance="small" :border="false" />
            <span class="text-2xl">-</span>
            <DateSelect v-model="dateTo" appearance="small" :border="false" />
          </template>
        </div>
        <button
          type="button"
          :class="{ hidden: sideOpen }"
          class="grid size-9 place-items-center rounded-md border border-gold bg-box-dark text-gold-highlight cursor-pointer"
          :aria-expanded="sideOpen"
          aria-label="Toggle side panel"
          @click="sideOpen = !sideOpen"
        >
          <font-awesome-icon :icon="['fas', 'angles-left']"></font-awesome-icon>
        </button>
      </div>
    </div>

    <section
      :class="{
        'col-end-2': sideOpen,
        'col-end-3': !sideOpen
      }"
      class="col-start-1 row-start-2 min-w-0 flex-1 overflow-y-auto px-1 pt-1 scrollbar-thumb-box-dark"
    >
      <div v-for="obj in dates" :key="obj.date.getTime()" class="mb-2">
        <h2 class="rounded-md bg-box-dark px-3 py-1 text-lg font-semibold text-gold-highlight">
          {{ formatWeekday(obj.date) }} {{ formatDate(obj.date) }}
        </h2>
        <div
          v-for="task in tasksForDate(obj.date)"
          :key="task.id"
          class="flex cursor-pointer items-center gap-2 px-2 py-0.5 text-primary-text rounded my-1 hover:bg-box-light"
          :class="{ 'bg-linear-to-r from-green-500 from-0% via-transparent via-30% to-transparent to-100%': task.status }"
          @click="openTask(task)"
        >
          <div
            :class="{ 'text-gray-500': obj.old }"
            class="relative text-xl"
          >
            <font-awesome-icon :icon="[obj.old ? 'fas' : 'far', task.status ? 'square-check' : 'square']" />
            <input @click.stop="toggleTask(task)" :disabled="obj.old || task.status" type="checkbox" :class="{ 'cursor-pointer': !obj.old && !task.status }" class="absolute inset-0 m-auto opacity-0" />
          </div>
          <span class="mr-auto" :class="{ 'line-through': isMissed(obj.date, task) }">{{ task.title }}</span>
          <div class="flex">
            <font-awesome-icon v-for="star in 5" :key="star" :icon="[star <= task.difficulty + 1 ? 'fas' : 'far', 'star']" />
          </div>
        </div>
      </div>
    </section>

    <div
        class="
          col-start-2
          col-end-3
          row-start-1
          row-end-3
          z-10
          flex
          flex-col
          gap-3
          overflow-y-auto
          rounded-l
          border-y
          border-l
          border-gold
          bg-box-dark
          p-2
          transition-transform
          duration-300
          ease-[cubic-bezier(0.22,1,0.36,1)]
          scrollbar-thumb-gold
        "
        :class="sideOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'"
        :inert="!sideOpen"
      >
        <button
          type="button"
          class="shrink-0 size-9 place-items-center rounded-md border border-gold bg-box-dark text-gold-highlight cursor-pointer"
          :aria-expanded="sideOpen"
          aria-label="Toggle side panel"
          @click="sideOpen = !sideOpen"
        >
          <font-awesome-icon :icon="['fas', 'angles-right']"></font-awesome-icon>
        </button>
        <div class="relative aspect-square w-full shrink-0 overflow-hidden rounded-2xl bg-[#3e4650] shadow-[inset_0_0_0_3px_#2a2118 border border-gold">
          <DungeonBackground />
          <PlayerModel />
          <button type="button" class="absolute top-2 left-2 z-10 rounded-sm bg-[#3a2418]/85 px-1.5 py-1 text-[0.62rem] leading-none text-box-light cursor-pointer" @click="resetCharacter">
            Reset Character
          </button>
          <button type="button" class="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-sm bg-[#8d2c22] px-2 py-1 text-center text-[0.68rem] leading-tight text-box-light cursor-pointer" @click="goToDungeon">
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
  </main>
</template>
