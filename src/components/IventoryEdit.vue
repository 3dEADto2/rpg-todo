<script lang="ts" setup>
    import type { Player, Item } from './../types';
    import type { Database } from './../managers/database';
    import { inject, onMounted, ref, computed, toRaw } from 'vue';
    import { Storage } from './../managers/storage';
    import ItemDisplay from './ItemDisplay.vue';

    interface IventoryEditResult {
        type: 'unknown' | 'save' | 'keep';
        success: boolean;
    }

    interface IventoryEditSaveResult extends IventoryEditResult {
        type: 'save';
        player: Player;
    }

    interface IventoryEditKeepResult extends IventoryEditResult {
        type: 'keep';
        player: Player;
    }

    const db = inject<Database>('db');

    const { player, newItemId } = defineProps<{
        player: Player | undefined;
        newItemId: string;
    }>();

    const emit = defineEmits<{
        (e: 'submit', result: IventoryEditSaveResult | IventoryEditKeepResult | IventoryEditResult): void;
    }>();

    const inventoryItems = ref<Item[] | undefined>();
    const newItemRef = ref<Item | undefined>();

    const oldItemRef = computed(() => {
        return inventoryItems.value?.find((item) => item.type === newItemRef?.value?.type);
    });

    const submitBlock = ref(false);

    const onSubmit = async (event: SubmitEvent) => {
        const btn = event.submitter;

        if (!(btn instanceof HTMLButtonElement)) return;

        if (!db) {
            console.error('Database instance not found!')
            return;
        }

        const rawPlayer = toRaw(player);

        if (!newItemRef.value || !rawPlayer) {
            emit('submit', {
                success: false,
                type: 'unknown',
            })
            return;
        };

        if (submitBlock.value) return;
        submitBlock.value = true;

        switch (btn.value) {
            case 'add': {
                const newIventoryItemIds = [ ...inventoryItems.value ?? [], newItemRef.value ].map((item) => item.id);
                rawPlayer.itemIds = newIventoryItemIds;
                const response = await db.addPlayer([rawPlayer]);

                emit('submit', {
                    success: !!response,
                    type: 'save',
                    player: rawPlayer
                })
                break;
            }
            case 'replace': {
                const newIventoryItemIds = inventoryItems.value?.filter((item) => item.id !== oldItemRef.value?.id).map((item) => item.id) ?? [];
                newIventoryItemIds.push(newItemRef.value.id);
                rawPlayer.itemIds = newIventoryItemIds;
                const response = await db.addPlayer([rawPlayer]);

                emit('submit', {
                    success: !!response,
                    type: 'save',
                    player: rawPlayer
                })
                break;
            }
            case 'keep': {
                emit('submit', {
                    success: true,
                    type: 'keep',
                    player: rawPlayer
                })
                break;
            }
            case 'cancel': {
                emit('submit', {
                    success: true,
                    type: 'keep',
                    player: rawPlayer
                })
                break;
            }
        }

        submitBlock.value = false;
    }

    onMounted(async () => {
        if (!player) return;

        inventoryItems.value = player.itemIds?.reduce((acc, curr) => {
            const item = Storage.items.find((i) => i.id === curr);
            if (item) acc.push(item);
            return acc;
        }, [] as Item[]) ?? undefined;

        newItemRef.value = Storage.items.find((item) => item.id === newItemId);
    });
</script>

<template>
    <form @submit.prevent="onSubmit" class="grid grid-cols-7 gap-1 bg-box-light w-1/2 p-1">
        <template v-if="player && newItemRef">
            <template v-if="oldItemRef">
                <ItemDisplay :item="oldItemRef" class="col-span-3" />
                <ItemDisplay :item="newItemRef" class="col-span-3 col-start-5" />
                <button type="submit" value="keep" class="col-span-3 bg-wood text-box-light rounded active:scale-97 cursor-pointer">Keep Item</button>
                <button type="submit" value="replace" class="col-span-3 col-start-5 bg-wood text-box-light rounded active:scale-97 cursor-pointer">Replace Item</button>
            </template>
            <template v-else>
                <ItemDisplay :item="newItemRef" class="col-span-3 col-start-3" />
                <button type="submit" value="add" class="col-span-3 bg-wood text-box-light rounded active:scale-97 cursor-pointer">Add Item</button>
                <button type="submit" value="cancel" class="col-span-3 col-start-5 bg-wood text-box-light rounded active:scale-97 cursor-pointer">Cancel</button>
            </template>
        </template>
    </form>
</template>