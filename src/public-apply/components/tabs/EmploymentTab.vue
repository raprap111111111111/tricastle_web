<!-- src/public-apply/components/tabs/EmploymentTab.vue -->
<script setup lang="ts">
import { ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Textarea from 'primevue/textarea'
import DatePicker from 'primevue/datepicker'
import Checkbox from 'primevue/checkbox'
import Select from 'primevue/select'
import Button from 'primevue/button'
import type { EmploymentEntryValues } from '@/features/applicants/schemas/applicant.schema'

const props = defineProps<{
  initialValues?: EmploymentEntryValues[]
}>()

const emit = defineEmits<{
  (e: 'next', values: { employments: EmploymentEntryValues[] }): void
  (e: 'back'): void
}>()

const toast = useToast()
const submitted = ref(false)

const currencyOptions = [
  { label: 'PHP (₱)', value: 'PHP' },
  { label: 'JPY (¥)', value: 'JPY' },
  { label: 'USD ($)', value: 'USD' },
  { label: 'SAR (﷼)', value: 'SAR' },
  { label: 'AED (د.إ)', value: 'AED' },
]

function toISO(val: Date | null | undefined): string | null {
  if (!val || !(val instanceof Date) || isNaN(val.getTime())) return null
  const y = val.getFullYear()
  const m = String(val.getMonth() + 1).padStart(2, '0')
  const d = String(val.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function toDate(val: string | null | undefined): Date | null {
  if (!val) return null
  const d = new Date(val)
  return isNaN(d.getTime()) ? null : d
}

type DatePickerValue = Date | Date[] | (Date | null)[] | null | undefined

function toSingleDate(val: DatePickerValue): Date | null {
  if (!val) return null
  if (val instanceof Date) return val
  if (Array.isArray(val)) {
    const first = val[0]
    return first instanceof Date ? first : null
  }
  return null
}

const entries = ref<EmploymentEntryValues[]>(
  props.initialValues?.map((emp) => ({
    id: emp.id,
    company_name: emp.company_name ?? '',
    position: emp.position ?? '',
    industry: emp.industry ?? '',
    job_description: emp.job_description ?? '',
    date_started: emp.date_started ?? '',
    date_ended: emp.date_ended ?? null,
    is_current: emp.is_current ?? false,
    is_overseas: emp.is_overseas ?? false,
    country: emp.country ?? 'Philippines',
    city: emp.city ?? '',
    salary: emp.salary ?? null,
    salary_currency: emp.salary_currency ?? 'PHP',
    reason_for_leaving: emp.reason_for_leaving ?? '',
  })) ?? []
)

function getStartDate(idx: number): Date | null {
  return toDate(entries.value[idx]?.date_started)
}

function getEndDate(idx: number): Date | null {
  return toDate(entries.value[idx]?.date_ended)
}

function setStartDate(idx: number, val: DatePickerValue) {
  entries.value[idx].date_started = toISO(toSingleDate(val)) ?? ''
}

function setEndDate(idx: number, val: DatePickerValue) {
  entries.value[idx].date_ended = toISO(toSingleDate(val))
}

function addEntry() {
  entries.value.push({
    company_name: '',
    position: '',
    industry: '',
    job_description: '',
    date_started: '',
    date_ended: null,
    is_current: false,
    is_overseas: false,
    country: 'Philippines',
    city: '',
    salary: null,
    salary_currency: 'PHP',
    reason_for_leaving: '',
  })
}

function removeEntry(idx: number) {
  entries.value.splice(idx, 1)
}

function validate(): boolean {
  submitted.value = true

  // Employment is optional in backend if array is empty
  if (entries.value.length === 0) {
    return true
  }

  let hasErrors = false
  for (let i = 0; i < entries.value.length; i++) {
    const entry = entries.value[i]
    if (!entry.company_name?.trim() || !entry.position?.trim()) {
      hasErrors = true
      break
    }
  }

  if (hasErrors) {
    toast.add({
      severity: 'error',
      summary: 'Incomplete Employment History',
      detail: 'Please provide both the Company Name and Position for all added employment records.',
      life: 5000,
    })
    return false
  }

  return true
}

function onNext() {
  if (!validate()) return
  emit('next', { employments: entries.value })
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <section class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-3 border-b border-appleCore-100">
        <div>
          <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 flex items-center gap-2">
            <i class="pi pi-briefcase text-apricot-500" />
            Employment History &amp; Experience
          </h3>
          <p class="text-[11px] sm:text-xs text-blueberry-400 mt-0.5">
            List your relevant construction or technical work experience (local or overseas).
          </p>
        </div>
        <Button
          label="Add Employment"
          icon="pi pi-plus"
          size="small"
          class="!bg-emerald-50 !text-emerald-700 !border-emerald-300 hover:!bg-emerald-100 self-start sm:self-auto !text-xs sm:!text-sm"
          @click="addEntry"
        />
      </div>

      <!-- Empty state banner (optional section) -->
      <div
        v-if="entries.length === 0"
        class="text-center py-8 px-4 rounded-xl border-2 border-dashed border-appleCore-200 bg-appleCore-50/40 text-blueberry-500 mb-2"
      >
        <i class="pi pi-briefcase text-3xl mb-2 text-blueberry-300" />
        <p class="text-xs sm:text-sm font-semibold text-blueberry-800">No employment records added yet.</p>
        <p class="text-[11px] text-blueberry-400 mt-0.5 mb-3">
          If you have prior work experience, click below to add your job history.
        </p>
        <Button
          label="Add First Employment"
          icon="pi pi-plus"
          size="small"
          outlined
          severity="success"
          @click="addEntry"
        />
      </div>

      <!-- Entries loop -->
      <div
        v-for="(entry, idx) in entries"
        :key="idx"
        class="border rounded-xl p-4 sm:p-5 mb-4 relative transition-all"
        :class="
          submitted && (!entry.company_name?.trim() || !entry.position?.trim())
            ? 'border-red-300 bg-red-50/20'
            : 'border-appleCore-200 bg-appleCore-50/30'
        "
      >
        <div class="flex items-center justify-between mb-3 pb-2 border-b border-appleCore-100">
          <span class="text-xs font-bold text-blueberry-800 uppercase tracking-wider">
            Job #{{ idx + 1 }}
          </span>
          <button
            type="button"
            class="text-xs text-red-500 hover:text-red-700 font-medium inline-flex items-center gap-1 p-1"
            title="Remove record"
            @click="removeEntry(idx)"
          >
            <i class="pi pi-trash" /> Remove
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          <!-- Company Name (REQUIRED IF ADDED) -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Company Name <span class="text-red-500 font-bold">*</span>
            </label>
            <InputText
              v-model="entry.company_name"
              placeholder="e.g. ABC Construction Corp."
              class="w-full text-xs sm:text-sm"
              :invalid="submitted && !entry.company_name?.trim()"
            />
            <small v-if="submitted && !entry.company_name?.trim()" class="text-red-500 text-[11px] font-semibold">
              Company name is required
            </small>
          </div>

          <!-- Position (REQUIRED IF ADDED) -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Position <span class="text-red-500 font-bold">*</span>
            </label>
            <InputText
              v-model="entry.position"
              placeholder="e.g. Scaffolder / Carpenter"
              class="w-full text-xs sm:text-sm"
              :invalid="submitted && !entry.position?.trim()"
            />
            <small v-if="submitted && !entry.position?.trim()" class="text-red-500 text-[11px] font-semibold">
              Position is required
            </small>
          </div>

          <!-- Industry -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Industry
            </label>
            <InputText
              v-model="entry.industry"
              placeholder="e.g. Construction / Manufacturing"
              class="w-full text-xs sm:text-sm"
            />
          </div>

          <!-- Date Started -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Date Started
            </label>
            <DatePicker
              :model-value="getStartDate(idx)"
              date-format="yy-mm-dd"
              placeholder="YYYY-MM-DD"
              show-icon
              class="w-full text-xs sm:text-sm"
              @update:model-value="(v) => setStartDate(idx, v)"
            />
          </div>

          <!-- Date Ended -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Date Ended
            </label>
            <DatePicker
              :model-value="getEndDate(idx)"
              date-format="yy-mm-dd"
              placeholder="YYYY-MM-DD"
              show-icon
              class="w-full text-xs sm:text-sm"
              :disabled="entry.is_current"
              @update:model-value="(v) => setEndDate(idx, v)"
            />
          </div>

          <!-- Checkboxes: Current & Overseas -->
          <div class="flex items-center gap-4 py-2">
            <div class="flex items-center gap-2">
              <Checkbox
                v-model="entry.is_current"
                :binary="true"
                :input-id="`current_${idx}`"
                @change="() => { if (entry.is_current) entry.date_ended = null }"
              />
              <label :for="`current_${idx}`" class="text-xs font-medium text-blueberry-700 cursor-pointer">
                Present Job
              </label>
            </div>
            <div class="flex items-center gap-2">
              <Checkbox v-model="entry.is_overseas" :binary="true" :input-id="`overseas_${idx}`" />
              <label :for="`overseas_${idx}`" class="text-xs font-medium text-blueberry-700 cursor-pointer">
                Overseas
              </label>
            </div>
          </div>

          <!-- Country -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Country
            </label>
            <InputText v-model="entry.country" placeholder="Philippines" class="w-full text-xs sm:text-sm" />
          </div>

          <!-- City -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              City / Municipality
            </label>
            <InputText v-model="entry.city" placeholder="e.g. Quezon City" class="w-full text-xs sm:text-sm" />
          </div>

          <!-- Salary & Currency -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Monthly Salary
            </label>
            <div class="flex items-center gap-2">
              <Select
                v-model="entry.salary_currency"
                :options="currencyOptions"
                option-label="label"
                option-value="value"
                class="w-28 shrink-0 text-xs sm:text-sm"
                :pt="{
                  label: { class: '!py-2 !px-2 !text-xs truncate font-medium' },
                  dropdown: { class: '!w-6' }
                }"
              />
              <InputNumber
                v-model="entry.salary"
                :min="0"
                placeholder="0"
                fluid
                class="flex-1 min-w-0"
                input-class="w-full !text-xs sm:!text-sm !py-2"
              />
            </div>
          </div>

          <!-- Job Description -->
          <div class="flex flex-col gap-1 md:col-span-3">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Job Description / Main Duties
            </label>
            <Textarea
              v-model="entry.job_description"
              rows="2"
              placeholder="Describe your daily tasks and responsibilities..."
              auto-resize
              class="w-full text-xs sm:text-sm"
            />
          </div>

          <!-- Reason for Leaving -->
          <div v-if="!entry.is_current" class="flex flex-col gap-1 md:col-span-3">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-blueberry-700">
              Reason for Leaving
            </label>
            <InputText
              v-model="entry.reason_for_leaving"
              placeholder="e.g. Contract completed, Career growth..."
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