<script lang="ts" setup>
    import { type Item } from './../types';

    const { item } = defineProps<{
        item: Item;
    }>();
</script>

<template>
    <div class="flex flex-col gap-1 border">
        <div class="flex items-baseline gap-3">
            <img src="https://placehold.co/68x68" class="size-17" />
            <h4 class="text-2xl font-semibold">{{ item.name }}</h4>
        </div>
        <p class="italic wrap-break-word">{{ item.description }}</p>
        <div class="grid grid-cols-2 justify-items-center">
            <p class="col-span-1">CON: {{ item.stats.con }}</p>
            <p class="col-span-1">DEX: {{ item.stats.dex }}</p>
            <p class="col-span-1">STR: {{ item.stats.str }}</p>
            <p class="col-span-1">INT: {{ item.stats.int }}</p>
        </div>
        <p v-if="item.buffs" v-for="(buff, index) of item.buffs">
            {{ buff.title }}: {{ buff.description }}
        </p>
    </div>
</template>