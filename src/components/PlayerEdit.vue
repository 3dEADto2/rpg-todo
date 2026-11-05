<script lang="ts" setup>
    import { type Player } from './../types'
    import { ref, inject, toRaw, computed } from 'vue';
    import { Database } from './../managers/database';
    import StatEdit from './StatEdit.vue'
    import RadioSelect from './RadioSelect.vue'

    interface PlayerEditResult {
        success: boolean;
    }

    interface PlayerEditSaveResult extends PlayerEditResult {
        type: 'save';
        player: Player;
    }

    interface PlayerEditEditResult extends PlayerEditResult {
        type: 'edit';
        player: Player;
    }

    interface PlayerEditDeleteResult extends PlayerEditResult {
        type: 'delete';
        playerId: string;
    }

    const expForLevelUp = 1000; // TODO: dynamic lvl up exp?

    const statsByClass = {
        'warrior': {
            con: 3,
            dex: 2,
            str: 5,
            int: 1
        },
        'mage': {
            con: 3,
            dex: 2,
            str: 1,
            int: 5
        },
        'tank': {
            con: 5,
            dex: 2,
            str: 3,
            int: 1
        }
    }

    const playerClasses = ['warrior', 'mage', 'tank'] as const;

    const db = inject<Database>('db');

    const { player } = defineProps<{
        player?: Player
    }>();

    const emit = defineEmits<{
        (e: 'submit', result: PlayerEditSaveResult | PlayerEditEditResult | PlayerEditDeleteResult): void
    }>();

    const playerRef = ref<Player>(player ?? {
        id: '',
        name: '',
        level: 1,
        experience: 0,
        class: 'warrior',
        stats: {
            con: statsByClass['warrior'].con,
            dex: statsByClass['warrior'].dex,
            str: statsByClass['warrior'].str,
            int: statsByClass['warrior'].int
        },
        canEnterDungeon: false
    })

    const submitBlock = ref(false);

    const freeStatPoints = computed(() => {
        const { stats: { con, dex, str, int }, level, class: playerClass } = playerRef.value;
        const { con: bCon, dex: bDex, str: bStr, int: bInt } = statsByClass[playerClass];

        const spendPoints = (con - bCon) + (dex - bDex) + (str - bStr) + (int - bInt);

        return Math.max(0, level - 1 - spendPoints);
    })

    const onClassUpdate = (newClass: Player['class']) => {
        playerRef.value.stats.con = statsByClass[newClass].con;
        playerRef.value.stats.dex = statsByClass[newClass].dex;
        playerRef.value.stats.str = statsByClass[newClass].str;
        playerRef.value.stats.int = statsByClass[newClass].int;
    }

    const onSubmit = async (event: SubmitEvent) => {
        const btn = event.submitter;

        if (!(btn instanceof HTMLButtonElement)) return;

        if (!db) {
            console.error('Database instance not found!')
            return;
        }

        const rawPlayer = toRaw(playerRef.value);

        if (!rawPlayer.name.trim() && btn.value !== 'delete') {
            const tempResult = {
                success: false,
                type: btn.value as 'save' | 'edit' | 'delete'
            }

            if (btn.value === 'save' || btn.value === 'edit') {
                (tempResult as PlayerEditSaveResult | PlayerEditEditResult).player = rawPlayer;
            } else {
                (tempResult as PlayerEditDeleteResult).playerId = rawPlayer.id;
            }

            emit('submit', tempResult as PlayerEditSaveResult | PlayerEditEditResult | PlayerEditDeleteResult);
            return;
        }

        if (submitBlock.value) return;
        submitBlock.value = true;
        
        switch (btn.value) {
            case 'save': {
                const response = await db.addPlayer([rawPlayer]);

                emit('submit', {
                    success: !!response,
                    type: 'save',
                    player: rawPlayer
                })
                break;
            }
            case 'edit': {
                const response = await db.addPlayer([rawPlayer]);
                emit('submit', {
                    success: !!response,
                    type: 'edit',
                    player: rawPlayer
                });
                break;
            }
            case 'delete': {
                const response = await db.deletePlayer(rawPlayer.id);
                emit('submit', {
                    success: response,
                    type: 'delete',
                    playerId: rawPlayer.id
                })
                break;
            }
        }
        submitBlock.value = false;
    }
</script>

<template>
    <form @submit.prevent="onSubmit" class="grid grid-cols-12 grid-rows-7 gap-1 border w-3/4 border-gold rounded p-1 bg-box-light text-primary-text">
        <div v-if="submitBlock" class="col-span-full text-center text-6xl">
            <font-awesome-icon :icon="['fas', 'spinner']" spin></font-awesome-icon>
        </div>
        <template v-if="!submitBlock">
            <button v-if="!playerRef.id" type="submit" value="save" class="col-span-3 text-4xl bg-wood text-box-light rounded cursor-pointer active:scale-97">
                <font-awesome-icon :icon="['fas', 'floppy-disk']" />
            </button>
            <button v-if="playerRef.id" type="submit" value="edit" class="col-span-3 text-4xl bg-wood text-box-light rounded cursor-pointer active:scale-97">
                <font-awesome-icon :icon="['fas', 'pen-to-square']" />
            </button>
            <button v-if="playerRef.id" type="submit" value="delete" class="col-span-3 text-4xl bg-wood text-box-light rounded cursor-pointer active:scale-97">
                <font-awesome-icon :icon="['fas', 'trash']" />
            </button>
            <div class="col-span-7 row-start-2 flex justify-between items-center border">
                <input v-model="playerRef.name" type="text" placeholder="Username" class="bg-white text-3xl w-2/3 h-9 outline-none" required />
                <RadioSelect v-model="playerRef.class" @update:model-value="onClassUpdate" :options="playerClasses" :disabled="playerRef.level > 1" class="w-1/3 text-3xl" />
            </div>
            <div class="relative col-span-4 col-start-9 row-span-4 row-start-2">
                <img src="https://placehold.co/500x500" />
                <div class="absolute bottom-0 left-1/2 flex justify-center items-center size-1/3 -translate-x-1/2 p-1">
                    <div
                        class="absolute size-full bg-green-500 rounded-full"
                        :style="{ 'clip-path': `inset(${100 - playerRef.experience / (expForLevelUp / 100)}% 0 0 0)` }"
                    ></div>
                    <div class="absolute flex justify-center items-center size-8/9 bg-petrol rounded-full">
                        <h2 class="text-3xl font-bold text-gold-highlight">{{ playerRef.level }}</h2>
                    </div>
                </div>
            </div>
            <div class="col-span-7 text-transparent">devision</div>
            <div class="col-span-3 flex items-center">
                <StatEdit
                    v-model="playerRef.stats.con"
                    :decrease-disabled="statsByClass[playerRef.class].con >= playerRef.stats.con"
                    :increase-disabled="freeStatPoints <= 0"
                    type="con"
                    class="text-3xl font-semibold w-full" 
                />
            </div>
            <div class="col-span-3 col-start-5 flex items-center">
                <StatEdit
                    v-model="playerRef.stats.dex"
                    :decrease-disabled="statsByClass[playerRef.class].dex >= playerRef.stats.dex"
                    :increase-disabled="freeStatPoints <= 0"
                    type="dex"
                    class="text-3xl font-semibold w-full"
                />
            </div>
            <div class="col-span-3 flex items-center">
                <StatEdit
                    v-model="playerRef.stats.str"
                    :decrease-disabled="statsByClass[playerRef.class].str >= playerRef.stats.str"
                    :increase-disabled="freeStatPoints <= 0"
                    type="str"
                    class="text-3xl font-semibold w-full"
                />
            </div>
            <div class="col-span-3 col-start-5 flex items-center">
                <StatEdit
                    v-model="playerRef.stats.int"
                    :decrease-disabled="statsByClass[playerRef.class].int >= playerRef.stats.int"
                    :increase-disabled="freeStatPoints <= 0"
                    type="int"
                    class="text-3xl font-semibold w-full"
                />
            </div>
            <div class="col-span-full row-span-3 bg-yellow-300">inventory</div>
        </template>
    </form>
</template>