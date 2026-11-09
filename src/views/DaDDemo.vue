<script lang="ts" setup>
    import { ref, toRaw } from 'vue';
    const dummyData = ref([
        {
            text: 'test1',
            id: 1
        },
        {
            text: 'test2',
            id: 2
        },
        {
            text: 'test3',
            id: 3
        },
        {
            text: 'test4',
            id: 4
        },
        {
            text: 'test5',
            id: 5
        }
    ]);

    const onUpdate = (update: { sourceIndex: number, targetIndex: number }) => {
        const data = dummyData.value;
        const source = data[update.sourceIndex];
        const { sourceIndex, targetIndex } = update;

        if (!source || targetIndex < 0 || targetIndex >= dummyData.value.length) return;

        data.splice(sourceIndex, 1);
        data.splice(targetIndex, 0, source);

        dummyData.value = data;
    }
</script>

<template>
    <div class="bg-black">
        <div class="grid grid-cols-9 grid-rows-3 gap-1 size-full bg-gray-800" v-drag-container="onUpdate">
            <div v-for="data of dummyData" :key="data.id" v-drag class="bg-gray-500 size-full">{{ data.id }}: {{ data.text }}</div>
        </div>
    </div>
</template>