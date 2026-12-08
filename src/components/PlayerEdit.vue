<script lang="ts" setup>
    import { type Player } from './../types'
    import { ref, inject, toRaw, computed } from 'vue';
    import { Database } from './../managers/database';
    import StatEdit from './StatEdit.vue'
    import RadioSelect from './RadioSelect.vue'
    import PlayerEntity from './../managers/player';
    import { ToastManager } from './../managers/toast';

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

    const newPlayerData = {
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
    } as Player

    const playerClasses = ['warrior', 'mage', 'tank'] as const;

    const db = inject<Database>('db');
        const toast = (inject<() => ToastManager | undefined>('toast'))?.();

    const { playerEntity } = defineProps<{
        playerEntity: PlayerEntity
    }>();

    const playerRef = ref<Player>(playerEntity?.rawData ?? structuredClone(newPlayerData))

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

    const onSubmit = (event: SubmitEvent) => {
        const btn = event.submitter;

        if (!(btn instanceof HTMLButtonElement)) return;

        if (!db) {
            console.error('Database instance not found!')
            return;
        }

        const rawPlayer = toRaw(playerRef.value);

        if (submitBlock.value) return;
        submitBlock.value = true;

        const onUpdateId = playerEntity?.onUpdate((data) => {
             if (!data.success) {
                toast?.addToast({
                    id: '',
                    title: `Player ${data.type} failed`,
                    type: 'error',
                    message: `Failed to ${data.type} the player with id: ${data.player?.id ?? 'NO ID'}`,
                    duration: 3000
                });
            } else {
                toast?.addToast({
                    id: '',
                    title: `Player ${data.type} succeeded`,
                    type: 'success',
                    message: '',
                    duration: 1500
                });
            }

            playerRef.value = playerEntity.rawData ?? structuredClone(newPlayerData);
            submitBlock.value = false;
            playerEntity.removeOnUpdate(onUpdateId!);
        })
        
        switch (btn.value) {
            case 'save': {
                playerEntity.newPlayer(rawPlayer);
                break;
            }
            case 'edit': {
                playerEntity.rawData = rawPlayer;
                break;
            }
            case 'delete': {
                playerEntity?.deletePlayer();
                break;
            }
        }
    }
</script>

<template>
    <form
        @submit.prevent="onSubmit"
        class="flex w-[min(54rem,90vw)] rounded-lg border-2 border-gold bg-box-light text-primary-text shadow-2xl"
    >
        <div v-if="submitBlock" class="flex w-full items-center justify-center p-16 text-6xl text-wood">
            <font-awesome-icon :icon="['fas', 'spinner']" spin></font-awesome-icon>
        </div>
        <template v-if="!submitBlock">
            <aside class="flex w-2/5 shrink-0 flex-col items-center gap-3 rounded-l-md bg-box-dark p-4">
                <div class="relative w-full overflow-hidden rounded-md border-2 border-gold shadow-md">
                    <img v-if="playerRef.class === 'warrior'" src="/images/Warrior.jpeg" class="w-full object-cover" />
                    <img v-if="playerRef.class === 'mage'" src="/images/Mage.jpeg" class="w-full object-cover" />
                    <img v-if="playerRef.class === 'tank'" src="/images/Tank.jpeg" class="w-full object-cover" />
                    <div class="absolute bottom-2 left-1/2 flex size-16 -translate-x-1/2 items-center justify-center rounded-full bg-box-dark p-1 shadow-lg ring-2 ring-gold">
                        <div
                            class="absolute inset-1 rounded-full bg-done"
                            :style="{ 'clip-path': `inset(${100 - playerRef.experience / (expForLevelUp / 100)}% 0 0 0)` }"
                        ></div>
                        <div class="absolute flex size-[78%] items-center justify-center rounded-full bg-petrol">
                            <h2 class="text-2xl font-bold text-gold-highlight">{{ playerRef.level }}</h2>
                        </div>
                    </div>
                </div>
                <p class="text-xs uppercase tracking-widest text-gold">
                    Level {{ playerRef.level }} · {{ playerRef.experience }} / {{ expForLevelUp }} XP
                </p>
            </aside>

            <section class="flex min-w-0 grow flex-col gap-4 p-5">
                <h1 class="text-3xl font-bold text-title-text">
                    {{ playerRef.id ? 'Edit Character' : 'Create new Character' }}
                </h1>

                <div class="flex gap-2">
                    <input
                        v-model="playerRef.name"
                        type="text"
                        placeholder="Username"
                        class="h-11 min-w-0 grow rounded-md border border-gold/60 bg-white px-3 text-xl outline-none focus:border-gold-highlight focus:ring-2 focus:ring-gold-highlight/40"
                        required
                    />
                    <RadioSelect
                        v-model="playerRef.class"
                        @update:model-value="onClassUpdate"
                        :options="playerClasses"
                        :disabled="playerRef.level > 1"
                        class="z-10 h-11 w-36 shrink-0 rounded-md text-lg capitalize [&>button]:h-full [&>button]:px-3"
                    />
                </div>

                <div class="flex items-center justify-between border-b border-gold/50 pb-1">
                    <h3 class="text-xs font-bold uppercase tracking-widest text-secondary-text">Stats</h3>
                    <span
                        :class="freeStatPoints > 0 ? 'border-gold-highlight bg-gold-highlight/20 text-title-text' : 'border-gold/40 text-secondary-text'"
                        class="rounded-full border px-3 py-0.5 text-sm font-semibold"
                    >Free points: {{ freeStatPoints }}</span>
                </div>

                <div class="grid grid-cols-2 gap-3">
                    <StatEdit
                        v-model="playerRef.stats.con"
                        :decrease-disabled="statsByClass[playerRef.class].con >= playerRef.stats.con"
                        :increase-disabled="freeStatPoints <= 0"
                        type="con"
                        class="rounded-md border border-gold/60 bg-white/40 px-3 py-2 text-2xl font-semibold"
                    />
                    <StatEdit
                        v-model="playerRef.stats.dex"
                        :decrease-disabled="statsByClass[playerRef.class].dex >= playerRef.stats.dex"
                        :increase-disabled="freeStatPoints <= 0"
                        type="dex"
                        class="rounded-md border border-gold/60 bg-white/40 px-3 py-2 text-2xl font-semibold"
                    />
                    <StatEdit
                        v-model="playerRef.stats.str"
                        :decrease-disabled="statsByClass[playerRef.class].str >= playerRef.stats.str"
                        :increase-disabled="freeStatPoints <= 0"
                        type="str"
                        class="rounded-md border border-gold/60 bg-white/40 px-3 py-2 text-2xl font-semibold"
                    />
                    <StatEdit
                        v-model="playerRef.stats.int"
                        :decrease-disabled="statsByClass[playerRef.class].int >= playerRef.stats.int"
                        :increase-disabled="freeStatPoints <= 0"
                        type="int"
                        class="rounded-md border border-gold/60 bg-white/40 px-3 py-2 text-2xl font-semibold"
                    />
                </div>

                <div class="mt-auto flex gap-3">
                    <button
                        v-if="!playerRef.id"
                        type="submit"
                        value="save"
                        class="flex grow cursor-pointer items-center justify-center gap-2 rounded-md border border-gold bg-wood px-4 py-2 text-xl font-semibold text-box-light transition hover:bg-wood/85 active:scale-97"
                    >
                        <font-awesome-icon :icon="['fas', 'floppy-disk']" /> Create
                    </button>
                    <template v-else>
                        <button
                            type="submit"
                            value="edit"
                            class="flex grow cursor-pointer items-center justify-center gap-2 rounded-md border border-gold bg-wood px-4 py-2 text-xl font-semibold text-box-light transition hover:bg-wood/85 active:scale-97"
                        >
                            <font-awesome-icon :icon="['fas', 'floppy-disk']" /> Save
                        </button>
                        <button
                            type="submit"
                            value="delete"
                            formnovalidate
                            class="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-ruby bg-ruby px-4 py-2 text-xl font-semibold text-box-light transition hover:bg-ruby/85 active:scale-97"
                        >
                            <font-awesome-icon :icon="['fas', 'trash']" /> Delete
                        </button>
                    </template>
                </div>
            </section>
        </template>
    </form>
</template>