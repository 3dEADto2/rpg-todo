<script lang="ts" setup>
    import { ref, watch } from 'vue';

    const { dateChecker, appearance = 'default', border = true } = defineProps<{
        dateChecker?: (date: Date | null) => boolean
        appearance?: 'default' | 'small',
        border?: boolean
    }>();

    const isValidDate = ref(true);

    const dateModel = defineModel<Date | null>({ default: null });

    const dateInputRef = ref<HTMLInputElement | null>(null);
    const dateInputValue = ref('');

    const formattedDate = ref('');

    const setDateModel = (newVal: Date | null) => {
        dateModel.value = newVal;

        if (dateChecker) {
            isValidDate.value = dateChecker(newVal);
        }
    }

    watch(dateInputValue, (newValue) => {
        if (!newValue) {
            dateModel.value = null;
            formattedDate.value = '';
            return;
        }

        const [year, month, day] = newValue.split('-');
        const newDate = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));

        formattedDate.value = new Intl.DateTimeFormat('de-DE', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        }).format(
            newDate
        );

        setDateModel(newDate);
    })

    const onFormattedDateChange = (event: Event) => {
        const input = event.target as HTMLInputElement;
        const [dayStr, monthStr, yearStr] = input.value.split('.');

        const day = Number(dayStr);
        const month = Number(monthStr);
        const year = Number(yearStr);

        if (isNaN(day) || isNaN(month) || isNaN(year)) {
            dateInputValue.value = '';
            formattedDate.value = '';
            return;
        }
        
        setDateModel(new Date(Date.UTC(Number(year), Number(month) - 1, Number(day))));
        dateInputValue.value = `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    }

    watch(dateModel, (newValue) => {
        if (!newValue) {
            dateInputValue.value = '';
            formattedDate.value = '';
            return;
        }

        dateInputValue.value = `${newValue.getUTCFullYear().toString().padStart(4, '0')}-${(newValue.getUTCMonth() + 1).toString().padStart(2, '0')}-${newValue.getUTCDate().toString().padStart(2, '0')}`;
        formattedDate.value = new Intl.DateTimeFormat('de-DE', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        }).format(newValue);
    }, { immediate: true })

    defineExpose({
        valid: isValidDate
    });
</script>

<template>
    <div
        class="relative"
        :class="appearance === 'small' ? 'h-9 w-29 text-sm' : 'h-7 w-40 rounded bg-box-dark text-box-light'"
    >
        <input v-model="dateInputValue" ref="dateInputRef" type="date" class="absolute top-0 right-0 size-full opacity-0" />
        <div
            class="absolute top-0 left-0 flex size-full items-center"
            :class="{
                'border': border,
                'justify-center rounded-md bg-box-dark px-2': appearance === 'small',
                'border-gold': appearance === 'small' && isValidDate,
                'border-ruby': appearance === 'small' && !isValidDate,
                'gap-1 rounded py-1 pl-1 ring-3': appearance === 'default',
                'ring-red-500': appearance === 'default' && !isValidDate
            }"
        >
            <input
                v-model="formattedDate"
                @change="onFormattedDateChange"
                type="text"
                placeholder="DD.MM.YYYY"
                pattern="(0?[1-9]|[12][0-9]|3[01])\.(0?[1-9]|1[0-2])\.[0-9]{4}"
                class="size-full bg-transparent outline-none"
                :class="appearance === 'small' ? 'text-center font-medium text-gold-highlight' : 'grow rounded-l'"
            />
            <button @click="dateInputRef?.showPicker()" type="button" class="cursor-pointer text-gold-highlight rounded-r">
                <font-awesome-icon :icon="['fas', 'calendar']"></font-awesome-icon>
            </button>
        </div>
    </div>
</template>