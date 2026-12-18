<!-- src/public-apply/components/tabs/TattooTab.vue -->
<script setup lang="ts">
import { ref, watch } from 'vue'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Checkbox from 'primevue/checkbox'
import Button from 'primevue/button'
import type { TattooEntryValues } from '@/features/applicants/schemas/applicant.schema'

const props = defineProps<{
  modelValue?: { tattoos?: TattooEntryValues[]; [key: string]: any } | TattooEntryValues[]
  initialValues?: TattooEntryValues[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: any): void
  (e: 'next', values: { tattoos: TattooEntryValues[] }): void
  (e: 'back'): void
}>()

const locationOptions = [
  { label: 'Left Arm', value: 'left_arm' },
  { label: 'Right Arm', value: 'right_arm' },
  { label: 'Left Leg', value: 'left_leg' },
  { label: 'Right Leg', value: 'right_leg' },
  { label: 'Chest', value: 'chest' },
  { label: 'Back', value: 'back' },
  { label: 'Neck / Face', value: 'neck_face' },
  { label: 'Other', value: 'other' },
]

const sizeOptions = [
  { label: 'Small (< 5cm)', value: 'small' },
  { label: 'Medium (5-15cm)', value: 'medium' },
  { label: 'Large (> 15cm)', value: 'large' },
]

function getInitialList(): TattooEntryValues[] {
  if (Array.isArray(props.modelValue)) {
    return props.modelValue
  }
  if (props.modelValue && typeof props.modelValue === 'object' && Array.isArray(props.modelValue.tattoos)) {
    return props.modelValue.tattoos
  }
  if (props.initialValues) {
    return props.initialValues
  }
  return []
}

const entries = ref<TattooEntryValues[]>(
  getInitialList().map((t) => ({
    id: t.id,
    location: t.location ?? 'left_arm',
    size: t.size ?? 'small',
    is_visible: t.is_visible ?? false,
    description: t.description ?? '',
    photo_path: t.photo_path ?? null,
  }))
)

// Sync entries with parent modelValue
watch(
  entries,
  (newVal) => {
    if (Array.isArray(props.modelValue)) {
      emit('update:modelValue', newVal)
    } else if (props.modelValue && typeof props.modelValue === 'object') {
      emit('update:modelValue', {
        ...props.modelValue,
        tattoos: newVal,
      })
    }
  },
  { deep: true }
)

function addEntry() {
  entries.value.push({
    location: 'left_arm',
    size: 'small',
    is_visible: false,
    description: '',
    photo_path: null,
  })
}

function removeEntry(idx: number) {
  entries.value.splice(idx, 1)
}

function onNext() {
  emit('next', { tattoos: entries.value })
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <section class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <div class="flex items-center justify-between mb-4 pb-3 border-b border-appleCore-100">
        <div>
          <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 flex items-center gap-2">
            <i class="pi pi-pencil text-apricot-500" />
            Tattoos &amp; Body Marks
          </h3>
          <p class="text-[11px] sm:text-xs text-blueberry-400 mt-0.5">
            If you do not have tattoos or body marks, you may proceed by clicking Next.
          </p>
        </div>
        <Button
          label="Add Tattoo"
          icon="pi pi-plus"
          size="small"
          class="!bg-emerald-50 !text-emerald-700 !border-emerald-300 hover:!bg-emerald-100 !text-xs sm:!text-sm"
          @click="addEntry"
        />
      </div>

      <div v-if="entries.length === 0" class="text-center py-8 text-blueberry-400">
        <i class="pi pi-check-circle text-3xl mb-2 text-emerald-500" />
        <p class="text-xs sm:text-sm font-semibold text-blueberry-800">No tattoos recorded.</p>
        <p class="text-[11px] text-blueberry-400 mt-0.5">Click Next to continue to the review step.</p>
      </div>

      <div
        v-for="(entry, idx) in entries"
        :key="idx"
        class="border border-appleCore-200 rounded-xl p-4 mb-4 relative bg-appleCore-50/30"
      >
        <div class="flex items-center justify-between mb-3 pb-2 border-b border-appleCore-100">
          <span class="text-xs font-bold text-blueberry-800 uppercase tracking-wider">
            Tattoo #{{ idx + 1 }}
          </span>
          <button
            type="button"
            class="text-xs text-red-500 hover:text-red-700 font-medium inline-flex items-center gap-1 p-1"
            title="Remove tattoo"
            @click="removeEntry(idx)"
          >
            <i class="pi pi-trash" /> Remove
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Location <span class="text-red-500 font-bold">*</span>
            </label>
            <Select
              v-model="entry.location"
              :options="locationOptions"
              option-label="label"
              option-value="value"
              placeholder="Select location"
              class="w-full text-xs sm:text-sm"
            />
          </div>

          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Size
            </label>
            <Select
              v-model="entry.size"
              :options="sizeOptions"
              option-label="label"
              option-value="value"
              placeholder="Select size"
              class="w-full text-xs sm:text-sm"
            />
          </div>

          <div class="flex items-end gap-2 pb-2">
            <Checkbox v-model="entry.is_visible" :binary="true" :input-id="`visible_${idx}`" />
            <label :for="`visible_${idx}`" class="text-xs font-medium text-blueberry-700 select-none cursor-pointer">
              Visible with regular clothes
            </label>
          </div>

          <div class="flex flex-col gap-1 md:col-span-3">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Description / Details
            </label>
            <InputText
              v-model="entry.description"
              placeholder="e.g. Tribal design, Kanji symbol, Text..."
              class="w-full text-xs sm:text-sm"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- Navigation -->
    <div class="flex items-center justify-between gap-3 pt-2">
      <Button
        type="button"
        label="Back"
        icon="pi pi-arrow-left"
        severity="secondary"
        outlined
        size="small"
        @click="emit('back')"
      />
      <Button
        type="button"
        label="Next"
        icon="pi pi-arrow-right"
        icon-pos="right"
        size="small"
        class="!bg-apricot-500 hover:!bg-apricot-600 !border-apricot-500 !text-white"
        @click="onNext"
      />
    </div>
  </div>
</template>