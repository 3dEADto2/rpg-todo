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
    <form @submit.prevent="onSubmit" class="grid grid-cols-12 grid-rows-3 gap-1 border w-3/4 max-h-9/12 border-gold rounded p-1 bg-box-light">
        <template v-if="validPlayer">
            <div class="col-span-4 row-span-full flex flex-col gap-1 h-full overflow-y-auto">
                <button
                    v-for="dungeon of Storage.dungeons"
                    :key="dungeon.id"
                    @click="shownDungeonRef = dungeon"
                    type="button"
                    class="text-xl font-semibold cursor-pointer hover:underline active:scale-97 px-1 text-start bg-wood text-box-light rounded"
                >{{ dungeon.title }}</button>
            </div>
            <div class="col-span-8 row-span-full grid grid-cols-subgrid grid-rows-subgrid">
                <h4 class="col-span-3 text-2xl font-semibold">{{ shownDungeonRef?.title }}</h4>
                <div class="col-span-2 col-start-4 text-gold-highlight">
                    <template v-for="level of Object.values(TaskDifficulty).filter((el) => typeof el === 'number')" :key="level">
                        <font-awesome-icon v-if="(shownDungeonRef?.difficulty ?? 0) < level" :icon="['far', 'star']"></font-awesome-icon>
                        <font-awesome-icon v-else :icon="['fas', 'star']"></font-awesome-icon>
                    </template>
                </div>
                <div class="relative col-span-3 col-start-6 row-span-full flex justify-center items-center text-4xl">
                    <img src="/images/Dungeon.jpeg" class="rounded-md border border-gold"/>
                    <font-awesome-icon v-if="shownDungeonRef?.statRequirement && playerTotalStatCount < shownDungeonRef.statRequirement" :icon="['fas', 'lock']" class="absolute text-white" />
                    <template v-else>
                        <font-awesome-icon :icon="['fas', 'lock-open']" class="absolute top-3 left-3 text-white" />
                        <button type="submit" class="absolute size-full cursor-pointer">
                            <font-awesome-icon :icon="['fas', 'dungeon']" class="animate-ping text-white" />
                        </button>
                    </template>
                </div>
                <p class="col-span-2">Total Stats: {{ playerTotalStatCount }}</p>
                <p class="col-span-2 col-start-4">Required Stats: {{ shownDungeonRef?.statRequirement ?? 0 }}</p>
                <p class="col-span-full">{{ shownDungeonRef?.description ?? '' }}</p>
            </div>
        </template>
    </form>
</template>