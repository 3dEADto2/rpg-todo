<script lang="ts" setup>
    import Modal from './../components/Modal.vue';
    import PlayerEdit from './../components/PlayerEdit.vue';
    import { ref, inject, onMounted } from 'vue';
    import { Database } from './../managers/database.ts'
    import { ToastManager } from './../managers/toast';
    import { type Player } from './../types';

    const db = inject<Database>('db');
    const toast = (inject<() => ToastManager | undefined>('toast'))?.();
    
    const player = ref<Player | undefined>(undefined);

    const modalRef = ref<InstanceType<typeof Modal> | null>(null);

    const playerEditSubmit = async (result: any) => {
        if (!result.success) {
            toast?.addToast({
                id: '',
                title: `Player ${result.type} failed`,
                type: 'error',
                message: `Failed to ${result.type} the player with id: ${result.player?.id ?? result.playerId ?? 'NO ID'}`,
                duration: 3000
            });

            return;
        };

        modalRef?.value?.close();
        player.value = (await db?.getPlayer())?.[0];

        toast?.addToast({
            id: '',
            title: `Player ${result.type} succeeded`,
            type: 'success',
            message: '',
            duration: 2000
        });
    }
    
    onMounted(async () => {
        if (db) {
            player.value = (await db.getPlayer())?.[0];
        }
    })
</script>

<template>
    <Modal ref="modalRef">
        <PlayerEdit :player="player" @submit="playerEditSubmit" />
    </Modal>
    <div class="flex flex-col gap-1">
        <button @click="modalRef?.open()">OPEN MODAL</button>
    </div>
</template>