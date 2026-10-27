<script lang="ts" setup>
import { ref } from 'vue';

const isOpen = ref(false);

defineExpose({
    isOpen
});
</script>

<template>
    <Teleport to="body">
        <template v-if="isOpen">
            <slot></slot>
        </template>
    </Teleport>
</template>