<script lang="ts" setup generic="T extends readonly [string, ...string[]]">
    import { ref } from 'vue';

    const { disabled, options } = defineProps<{
        disabled?: boolean;
        options: T
    }>();

    const modelValue = defineModel<T[number]>({ required: true });

    const dropDownShown = ref(false);
</script>

<template>
    <div :class="{ 'text-box-light': !disabled, 'text-gray-500': disabled }" class="relative bg-wood">
        <button @click="disabled ? null : dropDownShown = !dropDownShown" :class="{ 'cursor-pointer': !disabled }" type="button" class="flex justify-between items-center gap-1 px-1 w-full">
            {{ modelValue ? modelValue : 'SELECT' }}
            <font-awesome-icon icon="chevron-down" />
        </button>
        <div v-if="dropDownShown" class="absolute top-full left-0 flex flex-col gap-1 border-t border-box-light w-full bg-wood">
            <template v-for="item of options" :key="item">
                <input @input="dropDownShown = false" type="radio" :id="`radio-${item}`" :value="item" v-model="modelValue" class="hidden" />
                <label :for="`radio-${item}`" class="block px-1 hover:underline cursor-pointer">{{ item }}</label>
            </template>
        </div>
    </div>
</template>