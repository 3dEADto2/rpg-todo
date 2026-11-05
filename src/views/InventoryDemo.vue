<script lang="ts" setup>
    import Modal from './../components/Modal.vue';
    import IventoryEdit from './../components/IventoryEdit.vue';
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
                title: `Iventory ${result.type} failed`,
                type: 'error',
                message: `Something went wrong while trying to ${result.type} the inventory`,
                duration: 3000
            });

            return;
        };

        modalRef?.value?.close();

        switch (result.type) {
            case 'save': {
                toast?.addToast({
                    id: '',
                    title: `Iventory saved for ${player.value?.name ?? 'NO USERNAME'}`,
                    type: 'success',
                    message: '',
                    duration: 2000
                });
                break;
            }
            case 'keep': {
                toast?.addToast({
                    id: '',
                    title: `Iventory kept for ${player.value?.name ?? 'NO USERNAME'}`,
                    type: 'info',
                    message: '',
                    duration: 2000
                });
                break;
            }
        }

        
    }
    
    onMounted(async () => {
        if (db) {
            const dbPlayer = (await db.getPlayer())?.[0];

            if (dbPlayer) {
                player.value = dbPlayer;
            }
        }
    })
</script>

<template>
    <Modal ref="modalRef">
        <IventoryEdit @submit="playerEditSubmit" :player="player" new-item-id="golden_sword" />
    </Modal>
    <div class="flex flex-col gap-1">
        <button @click="modalRef?.open()">OPEN MODAL</button>
        <button @click="console.log(player)">CLICKME</button>
    </div>
</template>