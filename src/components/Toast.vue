<script lang="ts" setup>
    import { ToastManager, type Toast } from './../managers/toast';
    import { ref, onUnmounted } from 'vue';

    const toastManager = new ToastManager();

    const currentToast = ref<Toast | undefined>();

    const toastUpdateId = toastManager.onToastUpdate((toast) => {
        currentToast.value = toast;
    })

    defineExpose({
        toastManager
    });

    onUnmounted(() => {
        toastManager.removeToastUpdate(toastUpdateId);
    });
</script>

<template>
    <Teleport to="body">
        <div
            v-if="currentToast"
            @click="toastManager.cancelToast()"
            :class="{
                'bg-green-500': currentToast?.type === 'success',
                'bg-red-500': currentToast?.type === 'error',
                'bg-blue-500': currentToast?.type === 'info'
            }"
            class="fixed top-1 right-1 w-1/6 text-box-light z-9999 shadow-lg rounded p-1 cursor-pointer toast-anim"
        >
            <h4 class="text-lg font-bold underline">{{ currentToast?.title ?? 'TOAST TITLE' }}</h4>
            <p class="wrap-break-word">{{ currentToast?.message ?? 'TOAST MESSAGE' }}</p>
        </div>
    </Teleport>
</template>

<style lang="css" scoped>
    .toast-anim {
        animation: slideIn 0.25s ease-in-out;
    }

    @keyframes slideIn {
        from {
            transform: translateX(100%);
        }
        to {
            transform: translateX(0);
        }
    }
</style>