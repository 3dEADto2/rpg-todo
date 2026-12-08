<script setup lang="ts">
import { Database } from './../managers/database';
import { computed, inject, onMounted, onUnmounted, reactive, ref, watch, type ComputedRef, toRaw } from 'vue';
import { TaskDifficulty, type Item, type Player, type Task, type Stats } from './../types';
import { Storage } from './../managers/storage';
import DateSelect from './../components/DateSelect.vue';
import Modal from './../components/Modal.vue';
import TaskEdit from './../components/TaskEdit.vue';
import DungeonAction from './../components/DungeonAction.vue';
import { ToastManager } from './../managers/toast';
import DungeonBackground from './../svg/DungeonBackground.vue';
import PlayerModel from './../svg/PlayerModel.vue';
import PlayerEntity from './../managers/player'
import PlayerEdit from './../components/PlayerEdit.vue';

// STATIC DATA
const expGainMap = new Map<TaskDifficulty, number>([
  [TaskDifficulty.EASY, 10],
  [TaskDifficulty.NORMAL, 30],
  [TaskDifficulty.MEDIUM, 50],
  [TaskDifficulty.HARD, 100],
  [TaskDifficulty.VERY_HARD, 150],
])

const today = utcDayFromLocal(new Date());

// VARIABLE DATA
const sideOpen = ref(false);
const taskEditModalRef = ref<InstanceType<typeof Modal> | null>(null);
const dungeonModalRef = ref<InstanceType<typeof Modal> | null>(null);

// TOAST MANAGER
const toast = (inject<() => ToastManager | undefined>('toast'))?.();

// DATABASE MANAGER
const db = inject('db') as Database;
const dbActionRunning = ref(false);
const dbBlockModalRef = ref<InstanceType<typeof Modal> | null>(null);

watch(dbActionRunning, (newVal) => {
  if (newVal) {
    dbBlockModalRef.value?.open();
  } else {
    dbBlockModalRef.value?.close();
  }
})

// TASK DATA
const tasks = ref<Task[] | undefined>();
const task = ref<Task | undefined>(undefined);

async function toggleTask(task: Task) {
  task.status = !task.status;
  dbActionRunning.value = true;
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

  dbActionRunning.value = false;

  if (task.status) {
    addExperience(expGainMap.get(task.difficulty) ?? 0)
  }
}

function addExperience(amount: number) {
  dbActionRunning.value = true;
  const expOnUpdateId = playerEntity.onUpdate((data) => {
    if (!data.success) {
      toast?.addToast({
        id: '',
        title: 'Add Experience Error',
        type: 'error',
        message: `Could not add experience`,
        duration: 3000
      });
    } else {
      toast?.addToast({
        id: '',
        title: 'Add Experience Success',
        type: 'success',
        message: `Added ${amount} experience`,
        duration: 1500
      })
    }

    dbActionRunning.value = false;
    playerEntity.removeOnUpdate(expOnUpdateId);
  })

  playerEntity.experience += amount;
}

async function taskEditSubmit(result: any) {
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

    taskEditModalRef?.value?.close();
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

function openTask(input: Task) {
  task.value = structuredClone(toRaw(input));
  taskEditModalRef.value?.open();
}

// PLAYER DATA
const playerXpProgress = ref(0);
const playerXpGoal = ref(0);
const playerName = ref('');
const playerStats = ref<Stats>({ str: -1, dex: -1, int: -1, con: -1 })
const playerExperience = ref(0);
const playerItemIds = ref<string[]>([])

const playerEntity = new PlayerEntity(db);
const playerEntityOnUpdateId = playerEntity.onUpdate((data) => {
  if (!data.success) {
    console.error('Failed to update player entity');
  } 

  playerXpProgress.value = Math.min(100, (playerEntity.experience / playerEntity.nextLevelUpAt) * 100);
  playerXpGoal.value = playerEntity.nextLevelUpAt;
  playerName.value = playerEntity.name;
  playerStats.value = {...playerEntity.stats};
  playerExperience.value = playerEntity.experience;
  playerItemIds.value = [...playerEntity.itemIds];
})
playerEntity.loadPlayer();

const playerEditModalRef = ref<InstanceType<typeof Modal> | null>(null);

watch(playerName, (newName) => {
  if (!newName?.trim() || newName === 'unknown') {
    playerEditModalRef?.value?.open();
  } else {
    playerEditModalRef?.value?.close();
  }
}, { immediate: true })

async function resetCharacter() {
  if (!playerEntity.id) {
    toast?.addToast({
      id: '',
      title: 'No character to reset',
      type: 'info',
      message: '',
      duration: 2000,
    });
    return;
  }

  const ok = await db.deletePlayer(playerEntity.id);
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

  playerEntity.loadPlayer(playerEntity.id)
  toast?.addToast({
    id: '',
    title: 'Character reset',
    type: 'success',
    message: '',
    duration: 1500,
  });
}

// DATES
const dateFrom = ref<Date | undefined>();
const dateTo = ref<Date | undefined>();
const dateFilterShown = ref(false);

const availableDates = computed(() => {
  if (!tasks.value) return [];

  return Array.from(tasks.value.reduce((acc, task) => {
    const taskDate = task.dueDate;
    const dateStr = taskDate.toDateString();
    const newDate = new Date(task.dueDate);
    acc.set(dateStr, {
      date: newDate,
      old: isBeforeToday(newDate)
    })
    return acc;
  }, new Map<string, { date: Date, old: boolean }>()).values()).sort((a, b) => a.date.getTime() - b.date.getTime());
})

const shownDates = computed(() => {
  return availableDates.value.filter(({ date }) => {
    if (dateFrom.value && date < dateFrom.value) return false;
    if (dateTo.value && date > dateTo.value) return false;
    return true;
  });
})

watch(availableDates, (newDates) => {
  if (newDates === undefined || !newDates.length) return;

  dateFrom.value = newDates[0]?.date;
  dateTo.value = newDates[newDates.length - 1]?.date;
}, { immediate: true })

function tasksForDate(date: Date) {
  const key = date.getTime();
  return tasks?.value?.filter((task) => {
    const due = task.dueDate instanceof Date ? task.dueDate : new Date(task.dueDate);
    return utcDay(due).getTime() === key;
  });
}

// #####
const statLine = computed(() => {
  const stats = playerStats.value;

  return [
    ['STR', stats?.str ?? 0],
    ['DEX', stats?.dex ?? 0],
    ['CON', stats?.con ?? 0],
    ['INT', stats?.int ?? 0],
  ] as const;
});

const inventorySlots = computed<(Item | null)[]>(() => {
  const owned = (playerItemIds.value)
    .map((id) => Storage.items.find((item) => item.id === id))
    .filter((item): item is Item => Boolean(item));

  return Array.from({ length: 9 }, (_, index) => owned[index] ?? null);
});

function goToDungeon() {
  dungeonModalRef.value?.open();
}

// HELPER FUNCTIONS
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

function utcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function utcDayFromLocal(date: Date) {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

onMounted(async() => {
    tasks.value = await db?.getTasks() ?? [];
})
onUnmounted(() => {
  playerEntity.removeOnUpdate(playerEntityOnUpdateId);
})
</script>

<template>
  <Modal ref="playerEditModalRef">
    <PlayerEdit :player-entity="playerEntity" />
  </Modal>
  <Modal ref="dbBlockModalRef">
    <div class="text-center text-6xl">
        <font-awesome-icon :icon="['fas', 'spinner']" spin></font-awesome-icon>
    </div>
  </Modal>
  <Modal ref="taskEditModalRef">
    <TaskEdit @submit="taskEditSubmit" :task="task" />
  </Modal>
  <Modal ref="dungeonModalRef">
    <DungeonAction :playerEntity="playerEntity" />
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
      <h1 class="flex items-center gap-2 px-2 text-2xl font-extrabold tracking-wide">
        <font-awesome-icon :icon="['fas', 'dungeon']" class="text-box-dark" />
        <span class="text-box-dark">RPG-ToDo</span>
      </h1>
      <div class="flex gap-1">
        <button type="button" @click="taskEditModalRef?.open()" class="size-9 cursor-pointer rounded-md border border-gold bg-box-dark text-xl leading-none text-gold-highlight">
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
      <div v-for="obj in shownDates" :key="obj.date.getTime()" class="mb-2">
        <h2 class="flex items-center gap-2 rounded-md border-l-4 border-gold-highlight bg-box-dark px-3 py-1 text-lg font-semibold text-gold-highlight shadow">
          <font-awesome-icon :icon="['fas', 'calendar']" class="text-base" />
          <span>{{ formatWeekday(obj.date) }} {{ formatDate(obj.date) }}</span>
          <span v-if="formatDate(today) === formatDate(obj.date)" class="ml-auto rounded-full bg-ruby px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-box-light">Today</span>
        </h2>
        <div
          v-for="task in tasksForDate(obj.date)"
          :key="task.id"
          class="group my-1.5 flex cursor-pointer items-center gap-3 rounded-md border border-l-4 py-1.5 pl-3 pr-3 text-primary-text shadow-sm transition hover:-translate-y-px hover:shadow-md"
          :class="task.status
            ? 'border-done/60 border-l-done bg-done/15'
            : isMissed(obj.date, task)
              ? 'border-ruby/30 border-l-ruby bg-ruby/5'
              : 'border-gold/40 border-l-gold-highlight bg-white/40 hover:bg-white/70'"
          @click="openTask(task)"
        >
          <div
            :class="task.status ? 'text-done' : obj.old ? 'text-gray-500' : 'text-wood'"
            class="relative text-2xl leading-none"
          >
            <font-awesome-icon :icon="[obj.old || task.status ? 'fas' : 'far', task.status ? 'square-check' : 'square']" />
            <input @click.stop="toggleTask(task)" :disabled="obj.old || task.status" type="checkbox" :class="{ 'cursor-pointer': !obj.old && !task.status }" class="absolute inset-0 m-auto opacity-0" />
          </div>
          <span
            class="mr-auto min-w-0 truncate font-medium"
            :class="{
              'text-secondary-text': task.status,
              'text-ruby line-through decoration-ruby/60': isMissed(obj.date, task)
            }"
          >{{ task.title }}</span>
          <span v-if="isMissed(obj.date, task)" class="rounded-full bg-ruby px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-box-light">Missed</span>
          <span v-else-if="task.status" class="text-xs font-semibold text-done">+{{ expGainMap.get(task.difficulty) ?? 0 }} XP</span>
          <div class="flex gap-0.5 text-sm text-gold-highlight" :title="`Difficulty ${task.difficulty + 1}/5`">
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
          <button type="button" class="absolute top-2 left-2 z-10 rounded-sm bg-[#3a2418]/85 px-1.5 py-1 text-[0.62rem] leading-none text-box-light cursor-pointer" @click="playerEditModalRef?.open()">
            Character Sheet
          </button>
          <button type="button" class="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-sm bg-[#8d2c22] px-2 py-1 text-center text-[0.68rem] leading-tight text-box-light cursor-pointer" @click="goToDungeon">
            Go to Dungeon<br>(Floor: 1)
          </button>
        </div>

        <div class="flex items-center gap-2 px-0.5">
          <div class="relative h-5 flex-1 overflow-hidden rounded-sm bg-wood border border-gold">
            <div class="absolute top-0 top-0 h-full bg-petrol text-xs text-center text-box-light" :style="{ width: `${playerXpProgress}%` }"></div>
            <div class="absolute top-0 top-0 h-full w-full text-xs text-center text-box-light">XP: {{ playerExperience }}/{{ playerXpGoal }}</div>
          </div>
          <span class="shrink-0 text-xs text-box-light">lvl: {{ playerEntity.level }}</span>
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
