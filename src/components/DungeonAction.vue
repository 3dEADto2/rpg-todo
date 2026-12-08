<script lang="ts" setup>
    import { type Player, type Item, type Dungeon, TaskDifficulty, type Monster, type Stats } from './../types';
    import { ref, inject, onMounted, computed, onUnmounted } from 'vue';
    import { Storage } from './../managers/storage';
    import { Database } from './../managers/database';
    import { BattleManager } from './../managers/battleManager';
    import PlayerEntity from './../managers/player'

    const db = inject<Database>('db');

    const { playerEntity } = defineProps<{
        playerEntity: PlayerEntity
    }>();

    const validPlayer = ref(false);
    const playerItemsRef = ref<Item[]>([]);
    const playerStats = ref<Stats>(playerEntity.stats);
    const playerTotalStatCount = computed(() => {
        let count = 0;

        count += Object.values(playerStats.value).reduce((acc, val) => acc + val, 0);

        count += playerItemsRef.value.reduce((acc, item) => acc + Object.values(item.stats).reduce((a, v) => a + v, 0), 0);

        return count;
    });

    const onUpdateId = playerEntity.onUpdate((data) => {
        playerItemsRef.value = Storage.items.filter((item) => playerEntity.itemIds.includes(item.id));
        playerStats.value = playerEntity.stats;
        validPlayer.value = !!playerEntity.id;
    })

    const shownDungeonRef = ref<Dungeon | undefined>(Storage.dungeons[0]);
    const isLocked = computed(() => playerTotalStatCount.value < (shownDungeonRef.value?.statRequirement ?? 0));

    const scaleMonster = (monster: Monster, lvl: number): Monster => {
        const scaledMonster = { ...monster };
        scaledMonster.stats.con *= lvl;
        scaledMonster.stats.dex *= lvl;
        scaledMonster.stats.str *= lvl;
        scaledMonster.stats.int *= lvl;

        return scaledMonster;
    }

    const onSubmit = async (event: SubmitEvent) => {
        const btn = event.submitter;

        if (!(btn instanceof HTMLButtonElement)) return;

        if (!db) {
            console.error('Database instance not found!')
            return;
        }

        if (!playerEntity.id || !shownDungeonRef.value) return;

        const dungeonMonsters = shownDungeonRef.value.monsters.reduce((monsters, dungeonMonster) => {
            const monster = Storage.monsters.find((m) => m.id === dungeonMonster.monsterId);
            if (!monster) return monsters;
            
            const scaledMonster = scaleMonster(monster, dungeonMonster.lvl);
            
            for (let i = 0; i < dungeonMonster.quantity; i++) {
                monsters.push(scaledMonster);
            }

            return monsters;
        }, [] as Monster[])

        const battleLogs = BattleManager.simulateBattle(playerEntity.rawData, dungeonMonsters);

        console.log(battleLogs)
    }

    onMounted(() => {
        playerItemsRef.value = Storage.items.filter((item) => playerEntity.itemIds.includes(item.id));
        validPlayer.value = !!playerEntity.id;
    })
    onUnmounted(() => {
        playerEntity.removeOnUpdate(onUpdateId);
    })
</script>

<template>
    <form
        @submit.prevent="onSubmit"
        class="flex w-[min(54rem,90vw)] h-[min(30rem,85vh)] overflow-hidden rounded-lg border-2 border-gold bg-box-light text-primary-text shadow-2xl"
    >
        <template v-if="validPlayer">
            <aside class="flex w-2/5 shrink-0 flex-col gap-2 overflow-y-auto bg-box-dark p-3">
                <h3 class="border-b border-gold/50 pb-2 text-xs font-bold uppercase tracking-widest text-gold">Dungeons</h3>
                <button
                    v-for="dungeon of Storage.dungeons"
                    :key="dungeon.id"
                    @click="shownDungeonRef = dungeon"
                    type="button"
                    :class="shownDungeonRef?.id === dungeon.id
                        ? 'border-gold-highlight bg-wood text-gold-highlight shadow-md'
                        : 'border-transparent bg-wood/50 text-box-light hover:border-gold/60 hover:bg-wood'"
                    class="flex cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2 text-start font-semibold transition active:scale-97"
                >
                    <span class="truncate">{{ dungeon.title }}</span>
                    <font-awesome-icon
                        :icon="['fas', playerTotalStatCount < dungeon.statRequirement ? 'lock' : 'lock-open']"
                        :class="playerTotalStatCount < dungeon.statRequirement ? 'text-ruby' : 'text-done'"
                        class="shrink-0 text-sm"
                    />
                </button>
            </aside>

            <section v-if="shownDungeonRef" class="flex min-w-0 grow flex-col gap-3 overflow-y-auto p-4">
                <header class="flex flex-wrap items-center justify-between gap-2">
                    <h4 class="text-2xl font-bold text-title-text">{{ shownDungeonRef.title }}</h4>
                    <div class="flex gap-0.5 text-gold-highlight" title="Difficulty">
                        <template v-for="level of Object.values(TaskDifficulty).filter((el) => typeof el === 'number')" :key="level">
                            <font-awesome-icon v-if="shownDungeonRef.difficulty < level" :icon="['far', 'star']"></font-awesome-icon>
                            <font-awesome-icon v-else :icon="['fas', 'star']"></font-awesome-icon>
                        </template>
                    </div>
                </header>

                <div class="relative overflow-hidden rounded-md border-2 border-gold shadow-md">
                    <img
                        src="/images/Dungeon.jpeg"
                        :class="isLocked ? 'brightness-50 grayscale' : ''"
                        class="h-40 w-full object-cover transition"
                    />
                    <div v-if="isLocked" class="absolute inset-0 flex items-center justify-center bg-black/30 text-4xl text-white">
                        <font-awesome-icon :icon="['fas', 'lock']" />
                    </div>
                    <button
                        v-else
                        type="submit"
                        class="group absolute inset-0 flex cursor-pointer items-center justify-center bg-black/20 transition hover:bg-black/40"
                    >
                        <span class="flex items-center gap-2 rounded-md border border-gold-highlight bg-box-dark/90 px-5 py-2 text-lg font-bold text-gold-highlight transition group-hover:scale-105 group-active:scale-95">
                            <font-awesome-icon :icon="['fas', 'dungeon']" />
                            Enter
                        </span>
                    </button>
                </div>

                <div class="grid grid-cols-2 gap-2 text-sm">
                    <div class="rounded-md border border-gold/60 bg-white/30 px-3 py-2">
                        <p class="text-xs uppercase tracking-wide text-secondary-text">Your Stats</p>
                        <p class="text-lg font-bold" :class="isLocked ? 'text-ruby' : 'text-done'">{{ playerTotalStatCount }}</p>
                    </div>
                    <div class="rounded-md border border-gold/60 bg-white/30 px-3 py-2">
                        <p class="text-xs uppercase tracking-wide text-secondary-text">Required Stats</p>
                        <p class="text-lg font-bold">{{ shownDungeonRef.statRequirement ?? 0 }}</p>
                    </div>
                </div>

                <p class="leading-snug text-secondary-text">{{ shownDungeonRef.description }}</p>
            </section>
        </template>
    </form>
</template>