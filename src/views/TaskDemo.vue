<script lang="ts" setup>
    import Modal from './../components/Modal.vue';
    import TaskEdit from './../components/TaskEdit.vue';
    import { ref, inject, onMounted } from 'vue';
    import { Database } from './../managers/database.ts'
    import { ToastManager } from './../managers/toast';
    import { type Task } from './../types';

    const db = inject<Database>('db');
    const toast = (inject<() => ToastManager | undefined>('toast'))?.();

    const tasksRef = ref<Task[]>([]);
    const taskRef = ref<Task | undefined>(undefined);

    const modalRef = ref<InstanceType<typeof Modal> | null>(null);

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
        tasksRef.value = await db?.getTasks() ?? [];
        taskRef.value = undefined;

        toast?.addToast({
            id: '',
            title: `Task ${result.type} succeeded`,
            type: 'success',
            message: '',
            duration: 2000
        });
    }

    onMounted(async() => {
        tasksRef.value = await db?.getTasks() ?? [];
    })
</script>

<template>
    <Modal ref="modalRef">
        <TaskEdit @submit="taskEditSubmit" :task="taskRef" />
    </Modal>
    <div class="flex flex-col gap-1">
        <button @click="modalRef?.open()">OPEN MODAL</button>
        <div class="flex flex-col gap-1 p-2">
            <button v-for="task of tasksRef" :key="task.id" @click="taskRef = task; modalRef?.open();">
                {{ task.title }}
            </button>
        </div>
    </div>
</template>