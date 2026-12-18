<!-- src/public-apply/components/tabs/EducationTab.vue -->
<script setup lang="ts">
import { ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Select from 'primevue/select'
import Button from 'primevue/button'
import type { EducationEntryValues } from '@/features/applicants/schemas/applicant.schema'

const props = defineProps<{
  initialValues?: EducationEntryValues[]
}>()

const emit = defineEmits<{
  (e: 'next', values: { educations: EducationEntryValues[] }): void
  (e: 'back'): void
}>()

const toast = useToast()
const submitted = ref(false)

const levelOptions = [
  { label: 'Elementary', value: 'elementary' },
  { label: 'High School / Junior High', value: 'high_school' },
  { label: 'Senior High School', value: 'senior_high' },
  { label: 'Vocational / Tech-Voc / TESDA', value: 'vocational' },
  { label: 'College / University', value: 'college' },
  { label: 'Postgraduate / Masteral', value: 'post_graduate' },
]

const statusOptions = [
  { label: 'Graduated', value: 'graduate' },
  { label: 'Undergraduate', value: 'undergraduate' },
  { label: 'Ongoing', value: 'ongoing' },
]

// ─── Remarks options mapped from EducationStatus enum ───────
const remarkOptions = [
  { label: 'GRADUATED', value: 'GRADUATED' },
  { label: 'UNDERGRADUATE', value: 'UNDERGRADUATE' },
  { label: 'ONGOING', value: 'ONGOING' },
]

function defaultRemarkFromStatus(status?: string): string {
  switch (status) {
    case 'undergraduate':
      return 'UNDERGRADUATE'
    case 'ongoing':
      return 'ONGOING'
    default:
      return 'GRADUATED'
  }
}

// Initialize with at least 1 default High School entry if none provided
const initialList: EducationEntryValues[] =
  props.initialValues && props.initialValues.length > 0
    ? props.initialValues.map((edu) => ({
        id: edu.id,
        education_level: edu.education_level ?? 'high_school',
        education_status: edu.education_status ?? 'graduate',
        school_name: edu.school_name ?? '',
        course: edu.course ?? '',
        year_started: typeof edu.year_started === 'number' ? edu.year_started : null,
        year_ended: typeof edu.year_ended === 'number' ? edu.year_ended : null,
        honors: edu.honors ?? '',
        remarks: edu.remarks || defaultRemarkFromStatus(edu.education_status),
      }))
    : [
        {
          education_level: 'high_school',
          education_status: 'graduate',
          school_name: '',
          course: '',
          year_started: null,
          year_ended: null,
          honors: '',
          remarks: 'GRADUATED',
        },
      ]

const entries = ref<EducationEntryValues[]>(initialList)

function onStatusChange(entry: EducationEntryValues) {
  if (
    !entry.remarks ||
    entry.remarks === 'GRADUATED' ||
    entry.remarks === 'UNDERGRADUATE' ||
    entry.remarks === 'ONGOING'
  ) {
    entry.remarks = defaultRemarkFromStatus(entry.education_status)
  }
}

function addEntry() {
  entries.value.push({
    education_level: 'high_school',
    education_status: 'graduate',
    school_name: '',
    course: '',
    year_started: null,
    year_ended: null,
    honors: '',
    remarks: 'GRADUATED',
  })
}

function removeEntry(idx: number) {
  entries.value.splice(idx, 1)
}

function validate(): boolean {
  submitted.value = true

  if (entries.value.length === 0) {
    toast.add({
      severity: 'error',
      summary: 'Education Required',
      detail: 'Please add at least one educational attainment record (e.g. High School or College).',
      life: 5000,
    })
    return false
  }

  let hasErrors = false
  for (let i = 0; i < entries.value.length; i++) {
    const entry = entries.value[i]
    if (!entry.education_level || !entry.education_status || !entry.school_name?.trim()) {
      hasErrors = true
      break
    }
  }

  if (hasErrors) {
    toast.add({
      severity: 'error',
      summary: 'Incomplete Education Details',
      detail: 'Please fill in the School Name, Level, and Status for all education entries.',
      life: 5000,
    })
    return false
  }

  return true
}

function onNext() {
  if (!validate()) return
  emit('next', { educations: entries.value })
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <section class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-3 border-b border-appleCore-100">
        <div>
          <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 flex items-center gap-2">
            <i class="pi pi-graduation-cap text-apricot-500" />
            Educational Background <span class="text-red-500 font-bold">*</span>
          </h3>
          <p class="text-[11px] sm:text-xs text-blueberry-400 mt-0.5">
            At least <strong>one education record</strong> is required for official AIS generation.
          </p>
        </div>
        <Button
          label="Add Another School"
          icon="pi pi-plus"
          size="small"
          class="!bg-emerald-50 !text-emerald-700 !border-emerald-300 hover:!bg-emerald-100 self-start sm:self-auto !text-xs sm:!text-sm"
          @click="addEntry"
        />
      </div>

      <!-- No entries warning -->
      <div
        v-if="entries.length === 0"
        class="text-center py-8 px-4 rounded-xl border-2 border-dashed border-red-200 bg-red-50/40 text-red-600 mb-4"
      >
        <i class="pi pi-exclamation-triangle text-2xl mb-2 text-red-500" />
        <p class="text-xs sm:text-sm font-semibold">No educational records added.</p>
        <p class="text-[11px] text-red-500 mt-0.5 mb-3">Please click below to add at least one school.</p>
        <Button
          label="Add Education Record"
          icon="pi pi-plus"
          size="small"
          severity="danger"
          @click="addEntry"
        />
      </div>

      <!-- Entries loop -->
      <div
        v-for="(entry, idx) in entries"
        :key="idx"
        class="border rounded-xl p-4 sm:p-5 mb-4 relative transition-all"
        :class="
          submitted && (!entry.school_name?.trim() || !entry.education_level || !entry.education_status)
            ? 'border-red-300 bg-red-50/20'
            : 'border-appleCore-200 bg-appleCore-50/30'
        "
      >
        <div class="flex items-center justify-between mb-3 pb-2 border-b border-appleCore-100">
          <span class="text-xs font-bold text-blueberry-800 uppercase tracking-wider">
            Record #{{ idx + 1 }}
          </span>
          <button
            v-if="entries.length > 1"
            type="button"
            class="text-xs text-red-500 hover:text-red-700 font-medium inline-flex items-center gap-1 p-1"
            title="Remove record"
            @click="removeEntry(idx)"
          >
            <i class="pi pi-trash" /> Remove
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          <!-- Education Level -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Education Level <span class="text-red-500 font-bold">*</span>
            </label>
            <Select
              v-model="entry.education_level"
              :options="levelOptions"
              option-label="label"
              option-value="value"
              placeholder="Select level"
              class="w-full text-xs sm:text-sm"
              :invalid="submitted && !entry.education_level"
            />
            <small v-if="submitted && !entry.education_level" class="text-red-500 text-[11px] font-semibold">
              Education level is required
            </small>
          </div>

          <!-- Status -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Status <span class="text-red-500 font-bold">*</span>
            </label>
            <Select
              v-model="entry.education_status"
              :options="statusOptions"
              option-label="label"
              option-value="value"
              placeholder="Select status"
              class="w-full text-xs sm:text-sm"
              :invalid="submitted && !entry.education_status"
              @change="onStatusChange(entry)"
            />
            <small v-if="submitted && !entry.education_status" class="text-red-500 text-[11px] font-semibold">
              Status is required
            </small>
          </div>

          <!-- School Name -->
          <div class="flex flex-col gap-1 md:col-span-2">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              School Name <span class="text-red-500 font-bold">*</span>
            </label>
            <InputText
              v-model="entry.school_name"
              placeholder="e.g. Batangas State University / Rizal High School"
              class="w-full text-xs sm:text-sm"
              :invalid="submitted && !entry.school_name?.trim()"
            />
            <small v-if="submitted && !entry.school_name?.trim()" class="text-red-500 text-[11px] font-semibold">
              School name is required
            </small>
          </div>

          <!-- Remarks (Editable: pick enum or type custom) -->
          <div class="flex flex-col gap-1 md:col-span-2">
            <div class="flex items-center justify-between">
              <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
                Remarks (AIS)
              </label>
              <span class="text-[10px] text-apricot-600 font-medium">Select enum or type custom</span>
            </div>
            <Select
              v-model="entry.remarks"
              :options="remarkOptions"
              option-label="label"
              option-value="value"
              editable
              placeholder="GRADUATED / UNDERGRADUATE / custom"
              class="w-full text-xs sm:text-sm"
            />
          </div>

          <!-- Course / Strand -->
          <div class="flex flex-col gap-1 md:col-span-2">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Course / Degree / Strand
            </label>
            <InputText
              v-model="entry.course"
              placeholder="e.g. BS Civil Engineering, TVL - SMAW, General Academic"
              class="w-full text-xs sm:text-sm"
            />
          </div>

          <!-- Years -->
          <div class="grid grid-cols-2 gap-2 md:col-span-2">
            <div class="flex flex-col gap-1">
              <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
                Year Started
              </label>
              <InputNumber
                v-model="entry.year_started"
                :use-grouping="false"
                :min="1950"
                :max="2099"
                placeholder="2018"
                fluid
                class="w-full"
                input-class="w-full !text-xs sm:!text-sm !py-2"
              />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
                Year Ended / Graduated
              </label>
              <InputNumber
                v-model="entry.year_ended"
                :use-grouping="false"
                :min="1950"
                :max="2099"
                placeholder="2022"
                fluid
                class="w-full"
                input-class="w-full !text-xs sm:!text-sm !py-2"
              />
            </div>
          </div>

          <!-- Honors -->
          <div class="flex flex-col gap-1 md:col-span-2">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Honors / Awards
            </label>
            <InputText
              v-model="entry.honors"
              placeholder="e.g. Cum Laude, With Honors, NC II Holder..."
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