<script lang="ts" setup>
    import { type Task, TaskDifficulty } from './../types'
    import { ref, inject, toRaw, computed } from 'vue';
    import { Database } from './../managers/database';
    import DateSelect from './DateSelect.vue';

    interface TaskEditResult {
        success: boolean;
    }

    interface TaskEditSaveResult extends TaskEditResult {
        type: 'save';
        task: Task;
    }

    interface TaskEditEditResult extends TaskEditResult {
        type: 'edit';
        task: Task;
    }

    interface TaskEditDeleteResult extends TaskEditResult {
        type: 'delete';
        taskId: string;
    }

    const db = inject<Database>('db');

    const { task } = defineProps<{
        task?: Task
    }>();

    const emit = defineEmits<{
        (e: 'submit', result: TaskEditSaveResult | TaskEditEditResult | TaskEditDeleteResult): void;
    }>();

    const getTomorrow = () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        return tomorrow;
    }

    const taskRef = ref<Task>(task ?? {
        id: '',
        title: '',
        text: '',
        status: false,
        difficulty: 0,
        dueDate: new Date()
    });

    const dateRef = ref<InstanceType<typeof DateSelect> | null>(null);

    const submitBlock = ref(false);

    const onSubmit = async (event: SubmitEvent) => {
        const btn = event.submitter;

        if (!(btn instanceof HTMLButtonElement)) return;

        if (!db) {
            console.error('Database instance not found!')
            return;
        }

        const tempTask = toRaw(taskRef.value);
        
        if ((!tempTask.title.trim() || !dateRef.value?.valid) && btn.value !== 'delete') {
            const tempResult = {
                success: false,
                type: btn.value as 'save' | 'edit' | 'delete',
            }

            if (tempResult.type === 'save' || tempResult.type === 'edit') {
                (tempResult as TaskEditSaveResult | TaskEditEditResult).task = tempTask;
            } else {
                (tempResult as TaskEditDeleteResult).taskId = tempTask.id;
            }

            emit('submit', tempResult as TaskEditSaveResult | TaskEditEditResult | TaskEditDeleteResult);

            return;
        }

        if (submitBlock.value) return;
        submitBlock.value = true;

        switch (btn.value) {
            case 'save': {
                const response = await db.addTasks([tempTask]);
                emit('submit', {
                    success: !!response,
                    type: 'save',
                    task: tempTask
                })
                break;
            }
            case 'edit': {
                const response = await db.addTasks([tempTask]);
                emit('submit', {
                    success: !!response,
                    type: 'edit',
                    task: tempTask
                });
                break;
            }
            case 'delete': {
                const response = await db.deleteTask(tempTask.id);
                emit('submit', {
                    success: response,
                    type: 'delete',
                    taskId: tempTask.id
                })
                break;
            }
        }

        submitBlock.value = false;
    }

    const dateChecker = (date: Date | null) => {
        if (
            !date ||
            !(date instanceof Date) ||
            isNaN(date.getTime()) ||
            date < new Date(new Date().setDate(new Date().getDate() - 1))
        ) return false;

        return true;
    }
</script>

<template>
    <form @submit.prevent="onSubmit" class="flex flex-col gap-1 border w-1/2 border-gold rounded p-1 bg-box-light text-primary-text">
        <div v-if="submitBlock" class="text-center text-6xl">
            <font-awesome-icon :icon="['fas', 'spinner']" spin></font-awesome-icon>
        </div>
        <template v-if="!submitBlock">
            <div class="flex justify-between gap-1">
                <input v-model="taskRef.title" type="text" placeholder="Task title" class="grow outline-none border-b border-wood font-semibold px-1" required />
                <DateSelect ref="dateRef" v-model="taskRef.dueDate" :date-checker="dateChecker" />
            </div>
            <textarea v-model="taskRef.text" rows="5" placeholder="Task discription" class="outline-none resize-none bg-gray-500/30 italic p-1"></textarea>
            <div class="flex justify-between gap-1 text-gold-highlight">
                <button v-for="level of Object.values(TaskDifficulty).filter((el) => typeof el === 'number')" @click="taskRef.difficulty = level" type="button" class="cursor-pointer">
                    <font-awesome-icon v-if="taskRef.difficulty < level" :icon="['far', 'star']"></font-awesome-icon>
                    <font-awesome-icon v-else :icon="['fas', 'star']"></font-awesome-icon>
                </button>
            </div>
            <div class="flex justify-between gap-1 text-2xl text-box-light">
                <button v-if="!taskRef.id" type="submit" class="grow cursor-pointer bg-wood rounded" value="save">
                    <font-awesome-icon :icon="['fas', 'floppy-disk']"></font-awesome-icon>
                </button>
                <button v-if="taskRef.id" type="submit" class="grow cursor-pointer bg-wood rounded" value="edit">
                    <font-awesome-icon :icon="['fas', 'pen-to-square']"></font-awesome-icon>
                </button>
                <button v-if="taskRef.id" type="submit" class="grow cursor-pointer bg-wood rounded" value="delete">
                    <font-awesome-icon :icon="['fas', 'trash']"></font-awesome-icon>
                </button>
            </div>
        </template>
    </form>
</template>