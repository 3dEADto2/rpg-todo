<script lang="ts" setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';

const slotContent = ref<HTMLDivElement | null>(null);
const slotWidth = ref(0);
let observer: ResizeObserver | null = null;

const isOpen = ref(false);

const open = () => {
    isOpen.value = true;
}

const close = () => {
    observer?.disconnect();
    isOpen.value = false;
}

watch(slotContent, (newValue) => {
    const element = newValue?.firstElementChild;
    if (!(element instanceof HTMLElement)) return;

    observer = new ResizeObserver(() => {
        slotWidth.value = element.getBoundingClientRect().width;
    })

    observer.observe(element);
});

defineExpose({
    open,
    close,
});

onBeforeUnmount(() => {
    observer?.disconnect();
})
</script>

<template>
    <Teleport to="body">
        <div v-if="isOpen" class="fixed top-0 left-0 z-50 h-screen w-screen bg-black/30 flex flex-col justify-center items-center">
            <div :style="{ width: `${slotWidth}px` }" class="flex justify-end">
                <button
                    @click="close()"
                    type="button"
                    class="cursor-pointer hover:text-red-500 translate-x-full text-white bg-black rounded-full px-1"
                >
                    <font-awesome-icon icon="x" />
                </button>
            </div>
            <div ref="slotContent" class="contents">
                <slot />
            </div>
        </div>
    </Teleport>
</template>