<script lang="ts" setup>
    import { ref } from 'vue';

    const { type, increaseDisabled, decreaseDisabled } = defineProps<{
        type?: 'str' | 'dex' | 'int' | 'con';
        increaseDisabled?: boolean;
        decreaseDisabled?: boolean;
    }>();

    const modelValue = defineModel({ default: 0 })

    let iconSVG = 'heart';
    switch (type) {
        case 'con':
            iconSVG = 'heart';
            break;
        case 'str':
            iconSVG = 'hand-fist';
            break;
        case 'dex':
            iconSVG = 'bolt-lightning';
            break;
        case 'int':
            iconSVG = 'wand-magic-sparkles';
            break;
    }

    const statIconRef = ref<any | null>(null);
    const animIsActive = ref(false);

    const increase = () => {
        const { $el: element } = statIconRef.value;

        if (element) {
            (element as HTMLElement).classList.add('stat-icon-anim');
            animIsActive.value = true;
        }

        modelValue.value++
    }

    const decrease = () => {
        const { $el: element } = statIconRef.value;

        if (element) {
            (element as HTMLElement).classList.add('stat-icon-anim');
            animIsActive.value = true;
        }

        if (modelValue.value > 0) {
            modelValue.value--
        }
    }

    const animEnd = () => {
        const { $el: element } = statIconRef.value;
        if (element) {
            (element as HTMLElement).classList.remove('stat-icon-anim');
        }
        animIsActive.value = false;
    }
</script>

<template>
    <div class="flex justify-between items-center gap-1">
        <button @click="decrease" :disabled="animIsActive || decreaseDisabled" :class="{
            'active:scale-95 cursor-pointer': !animIsActive && !decreaseDisabled,
            'text-gray-500': decreaseDisabled
        }" type="button">
            <font-awesome-icon :icon="['fas', 'circle-chevron-left']" />
        </button>
        <div class="flex gap-1 justify-center items-center">
            <font-awesome-icon ref="statIconRef" @animationend="animEnd" :icon="['fas', iconSVG]" />
            <p>/ {{ modelValue }}</p>
        </div>
        <button @click="increase" :disabled="animIsActive || increaseDisabled" :class="{
            'active:scale-95 cursor-pointer': !animIsActive && !increaseDisabled,
            'text-gray-500': increaseDisabled
        }" type="button">
            <font-awesome-icon :icon="['fas', 'circle-chevron-right']" />
        </button>
    </div>
</template>

<style lang="css" scoped>
    .stat-icon-anim {
        animation: ping 0.15s ease-in-out;
    }

    @keyframes ping {
        0% {
            transform: scale(1);
        }
        50% {
            transform: scale(1.2);
        }
        100% {
            transform: scale(1);
        }
    }
</style>