<script lang="ts" setup>
    import Modal from './../components/Modal.vue';
    import PlayerEdit from './../components/PlayerEdit.vue';
    import { ref, inject, onMounted } from 'vue';
    import { Database } from './../managers/database.ts'
    import PlayerEntity from './../managers/player.ts'

    const db = inject('db') as Database;
    
    const playerEntity = new PlayerEntity(db);
    playerEntity.loadPlayer();

    const playerLoaded = ref(false);

    const modalRef = ref<InstanceType<typeof Modal> | null>(null);

    onMounted(async () => {
        await playerEntity.loadPlayer();
        playerLoaded.value = true;
    })
</script>

<template>
    <Modal ref="modalRef">
        <PlayerEdit :playerEntity="playerEntity"/>
    </Modal>
    <div v-if="playerLoaded" class="flex flex-col gap-1">
        <button @click="modalRef?.open()">OPEN MODAL</button>
    </div>
</template>