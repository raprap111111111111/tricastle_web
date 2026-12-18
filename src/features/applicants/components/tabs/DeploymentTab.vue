<!-- src/features/applicants/components/tabs/DeploymentTab.vue -->
<script setup lang="ts">
import { watch, ref } from 'vue'
import { useForm } from 'vee-validate'
import Button from 'primevue/button'
import Select from 'primevue/select'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import DatePicker from 'primevue/datepicker'
import ToggleSwitch from 'primevue/toggleswitch'

import type { DeploymentFormValues } from '../../schemas/applicant.schema'

const props = defineProps<{
  initialValues?: DeploymentFormValues & {
    applied_position?: string | null
    trade_test_try?: string | null
    trade_test_date?: string | null
    english_proficiency_pct?: number | null
    japan_contacts?: Array<{
      affiliation_type: 'marucon' | 'non_marucon'
      name: string
      batch_no?: string | null
      company_name?: string | null
      relation?: string | null
      contact_number?: string | null
    }>
  }
}>()

const emit = defineEmits<{
  next: [values: any]
  back: []
  validate: [values: any | null]
}>()

// ─── Date Helpers ─────────────────────────────────────────────────────────────
function toDate(val: string | null | undefined): Date | null {
  if (!val) return null
  const d = new Date(val)
  return isNaN(d.getTime()) ? null : d
}

function toISO(val: Date | null | undefined): string | null {
  if (!val || !(val instanceof Date) || isNaN(val.getTime())) return null
  const y = val.getFullYear()
  const m = String(val.getMonth() + 1).padStart(2, '0')
  const d = String(val.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// ─── Form ─────────────────────────────────────────────────────────────────────
const { handleSubmit, values, setFieldValue, errors } = useForm<any>({
  initialValues: {
    applied_position:          props.initialValues?.applied_position ?? '',
    trade_test_try:            props.initialValues?.trade_test_try ?? '1st',
    trade_test_date:           props.initialValues?.trade_test_date ?? toISO(new Date()),
    english_proficiency_pct:   props.initialValues?.english_proficiency_pct ?? 0,
    skill_category:            props.initialValues?.skill_category ?? null,
    trade_or_occupation:       props.initialValues?.trade_or_occupation ?? '',
    understands_basic_english: props.initialValues?.understands_basic_english ?? true,
    jlpt_level:                props.initialValues?.jlpt_level ?? null,
    willing_to_be_deployed:    props.initialValues?.willing_to_be_deployed ?? true,
    preferred_work_location:   props.initialValues?.preferred_work_location ?? '',
    previous_japan_experience: props.initialValues?.previous_japan_experience ?? false,
    years_japan_experience:    props.initialValues?.years_japan_experience ?? 0,
    has_titp_certificate:      props.initialValues?.has_titp_certificate ?? false,
    titp_occupation:           props.initialValues?.titp_occupation ?? '',
    expected_salary:           props.initialValues?.expected_salary ?? null,
    expected_salary_currency:  props.initialValues?.expected_salary_currency ?? 'JPY',
    current_salary:            props.initialValues?.current_salary ?? null,
    current_salary_currency:   props.initialValues?.current_salary_currency ?? 'PHP',
  },
})

// ─── Japan Contacts State (Hydrated from initialValues) ───────────────────────
const initialMarucon = props.initialValues?.japan_contacts?.find(
  (c) => c.affiliation_type === 'marucon',
)
const hasMaruconContact = ref(!!initialMarucon)
const maruconContact = ref({
  affiliation_type: 'marucon' as const,
  name:             initialMarucon?.name ?? '',
  batch_no:         initialMarucon?.batch_no ?? '',
  company_name:     initialMarucon?.company_name ?? '',
  relation:         initialMarucon?.relation ?? '',
  contact_number:   initialMarucon?.contact_number ?? '',
})

const initialNonMarucon = props.initialValues?.japan_contacts?.find(
  (c) => c.affiliation_type === 'non_marucon',
)
const hasNonMaruconContact = ref(!!initialNonMarucon)
const nonMaruconContact = ref({
  affiliation_type: 'non_marucon' as const,
  name:             initialNonMarucon?.name ?? '',
  batch_no:         initialNonMarucon?.batch_no ?? '',
  company_name:     initialNonMarucon?.company_name ?? '',
  relation:         initialNonMarucon?.relation ?? '',
  contact_number:   initialNonMarucon?.contact_number ?? '',
})

// ─── Options ──────────────────────────────────────────────────────────────────
const tradeTryOptions = [
  { label: '1st Try', value: '1st' },
  { label: '2nd Try', value: '2nd' },
  { label: '3rd Try', value: '3rd' },
]

const skillCategoryOptions = [
  { label: 'Select skill category...', value: null },
  { label: 'Skilled',                  value: 'skilled' },
  { label: 'Semi-Skilled',             value: 'semi_skilled' },
  { label: 'Unskilled',                value: 'unskilled' },
]

const jlptOptions = [
  { label: 'Not tested / Unknown',    value: null },
  { label: 'N1 — Advanced',           value: 'N1' },
  { label: 'N2 — Upper Intermediate', value: 'N2' },
  { label: 'N3 — Intermediate',       value: 'N3' },
  { label: 'N4 — Elementary',         value: 'N4' },
  { label: 'N5 — Beginner',           value: 'N5' },
]

const currencyOptions = [
  { label: 'JPY — Japanese Yen',    value: 'JPY' },
  { label: 'PHP — Philippine Peso', value: 'PHP' },
  { label: 'USD — US Dollar',       value: 'USD' },
]

// ─── Payload Construction & Validation ────────────────────────────────────────
function constructPayload(formData: any) {
  const contacts = []
  if (hasMaruconContact.value && maruconContact.value.name.trim()) {
    contacts.push({ ...maruconContact.value })
  }
  if (hasNonMaruconContact.value && nonMaruconContact.value.name.trim()) {
    contacts.push({ ...nonMaruconContact.value })
  }
  return {
    ...formData,
    japan_contacts: contacts,
  }
}

watch(
  [values, hasMaruconContact, maruconContact, hasNonMaruconContact, nonMaruconContact],
  () => emit('validate', constructPayload(values)),
  { deep: true },
)

const onNext = handleSubmit((data) => {
  emit('next', constructPayload(data))
})
</script>

<template>
  <form class="flex flex-col gap-6" @submit.prevent="onNext">

    <!-- ─── 1. AIS Top Header: Trade Test Info ────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-6">
      <h3 class="text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-file-edit text-apricot-500" />
        AIS Header / Trade Test Information
      </h3>
      <p class="text-xs text-blueberry-400 mb-4">
        Printed at the top of the generated Applicant Information Sheet (AIS).
      </p>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Applied Position <span class="text-red-500">*</span>
          </label>
          <InputText
            :model-value="values.applied_position ?? ''"
            placeholder="e.g. SCAFFOLDER, REBAR WORKER"
            class="w-full"
            @update:model-value="(v) => setFieldValue('applied_position', v || null)"
          />
          <small v-if="errors.applied_position" class="text-red-500 text-xs">{{ errors.applied_position }}</small>
        </div>

        <div>
          <label class="block text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Trade Test Try <span class="text-red-500">*</span>
          </label>
          <Select
            :model-value="values.trade_test_try ?? '1st'"
            :options="tradeTryOptions"
            option-label="label"
            option-value="value"
            class="w-full"
            @update:model-value="(v) => setFieldValue('trade_test_try', v)"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Trade Test Date <span class="text-red-500">*</span>
          </label>
          <DatePicker
            :model-value="toDate(values.trade_test_date)"
            date-format="yy-mm-dd"
            placeholder="YYYY-MM-DD"
            show-icon
            class="w-full"
            @update:model-value="(v) => setFieldValue('trade_test_date', toISO(v as Date))"
          />
        </div>
      </div>
    </div>

    <!-- ─── 2. Language & English Proficiency ────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-6">
      <h3 class="text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-comment text-apricot-500" />
        Language Proficiency
      </h3>
      <p class="text-xs text-blueberry-400 mb-4">
        Printed on AIS Personal Information as:
        <strong class="text-blueberry-700">English: {{ values.english_proficiency_pct || 0 }}%</strong>
      </p>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            English Proficiency (%) <span class="text-red-500">*</span>
          </label>
          <InputNumber
            :model-value="values.english_proficiency_pct ?? 0"
            :min="0"
            :max="100"
            suffix="%"
            placeholder="0"
            class="w-full"
            @update:model-value="(v) => setFieldValue('english_proficiency_pct', v ?? 0)"
          />
        </div>

        <div class="flex items-center justify-between p-4 rounded-xl bg-appleCore-50 border border-appleCore-100">
          <div>
            <p class="text-sm font-semibold text-blueberry-800">Basic English</p>
            <p class="text-xs text-blueberry-500">Understands basic site instructions</p>
          </div>
          <ToggleSwitch
            :model-value="values.understands_basic_english ?? false"
            @update:model-value="(v) => setFieldValue('understands_basic_english', v)"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            JLPT Level
          </label>
          <Select
            :model-value="values.jlpt_level ?? null"
            :options="jlptOptions"
            option-label="label"
            option-value="value"
            placeholder="Select JLPT..."
            class="w-full"
            show-clear
            @update:model-value="(v) => setFieldValue('jlpt_level', v)"
          />
        </div>
      </div>
    </div>

    <!-- ─── 3. Skill & Trade ─────────────────────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-6">
      <h3 class="text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-wrench text-apricot-500" />
        Skill &amp; Trade
      </h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <div>
          <label class="block text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Skill Category
          </label>
          <Select
            :model-value="values.skill_category ?? null"
            :options="skillCategoryOptions"
            option-label="label"
            option-value="value"
            placeholder="Select skill category..."
            class="w-full"
            show-clear
            @update:model-value="(v) => setFieldValue('skill_category', v)"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Trade / Occupation
          </label>
          <InputText
            :model-value="values.trade_or_occupation ?? ''"
            placeholder="e.g. Formwork Carpenter, Scaffolder..."
            class="w-full"
            @update:model-value="(v) => setFieldValue('trade_or_occupation', v || null)"
          />
        </div>
      </div>
    </div>

    <!-- ─── 4. Prior Japan Experience & TITP ─────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-6">
      <h3 class="text-base font-serif font-semibold text-blueberry-800 mb-4 flex items-center gap-2">
        <i class="pi pi-history text-apricot-500" />
        Prior Japan Experience
      </h3>

      <div class="flex items-center justify-between p-4 rounded-xl bg-appleCore-50 border border-appleCore-100 mb-4">
        <div>
          <p class="text-sm font-semibold text-blueberry-800">Previously worked in Japan</p>
          <p class="text-xs text-blueberry-500">Via TITP or another program</p>
        </div>
        <ToggleSwitch
          :model-value="values.previous_japan_experience ?? false"
          @update:model-value="(v) => {
            setFieldValue('previous_japan_experience', v)
            if (!v) setFieldValue('years_japan_experience', 0)
          }"
        />
      </div>

      <div v-if="values.previous_japan_experience" class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label class="block text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Years of Japan Experience
          </label>
          <InputNumber
            :model-value="values.years_japan_experience ?? 0"
            :min="1"
            :max="50"
            suffix=" yr(s)"
            class="w-full"
            @update:model-value="(v) => setFieldValue('years_japan_experience', v ?? 1)"
          />
        </div>
        <div>
          <label class="block text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            TITP Occupation
          </label>
          <InputText
            :model-value="values.titp_occupation ?? ''"
            placeholder="e.g. Scaffolding, Reinforcing Bar"
            class="w-full"
            @update:model-value="(v) => setFieldValue('titp_occupation', v || null)"
          />
        </div>
      </div>
    </div>

    <!-- ─── 5. Salary Expectations & Present Job Salary ───────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-6">
      <h3 class="text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-money-bill text-apricot-500" />
        Salary Expectations
      </h3>
      <p class="text-xs text-blueberry-400 mb-4">
        Populates current and expected salary fields on the AIS profile.
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label class="block text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Expected Monthly Salary
          </label>
          <div class="flex gap-2">
            <Select
              :model-value="values.expected_salary_currency ?? 'JPY'"
              :options="currencyOptions"
              option-label="label"
              option-value="value"
              class="w-36 flex-shrink-0"
              @update:model-value="(v) => setFieldValue('expected_salary_currency', v)"
            />
            <InputNumber
              :model-value="values.expected_salary ?? undefined"
              placeholder="0"
              :min="0"
              :max-fraction-digits="2"
              class="flex-1 min-w-0"
              @update:model-value="(v) => setFieldValue('expected_salary', v ?? null)"
            />
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Current / Present Job Monthly Salary
          </label>
          <div class="flex gap-2">
            <Select
              :model-value="values.current_salary_currency ?? 'PHP'"
              :options="currencyOptions"
              option-label="label"
              option-value="value"
              class="w-36 flex-shrink-0"
              @update:model-value="(v) => setFieldValue('current_salary_currency', v)"
            />
            <InputNumber
              :model-value="values.current_salary ?? undefined"
              placeholder="0"
              :min="0"
              :max-fraction-digits="2"
              class="flex-1 min-w-0"
              @update:model-value="(v) => setFieldValue('current_salary', v ?? null)"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- ─── 6. Japan Contacts (AIS Bottom Questionnaire) ─────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-6">
      <h3 class="text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-users text-apricot-500" />
        Japan Contacts &amp; Relatives (AIS Questionnaire)
      </h3>
      <p class="text-xs text-blueberry-400 mb-4">
        Fills the two contact questionnaires at the bottom of the AIS sheet.
      </p>

      <!-- Marucon Contact -->
      <div class="p-4 rounded-xl border border-appleCore-100 bg-appleCore-50 mb-4">
        <div class="flex items-center justify-between mb-3">
          <label class="text-xs font-bold text-blueberry-800 uppercase tracking-wide">
            Do you know anyone in Japan affiliated with MARUCON?
          </label>
          <ToggleSwitch v-model="hasMaruconContact" />
        </div>

        <div v-if="hasMaruconContact" class="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
          <div>
            <label class="text-xs text-blueberry-700">Name *</label>
            <InputText v-model="maruconContact.name" placeholder="Full Name" class="w-full" />
          </div>
          <div>
            <label class="text-xs text-blueberry-700">Batch No.</label>
            <InputText v-model="maruconContact.batch_no" placeholder="e.g. Batch 12" class="w-full" />
          </div>
          <div>
            <label class="text-xs text-blueberry-700">Company Name</label>
            <InputText v-model="maruconContact.company_name" placeholder="Company in Japan" class="w-full" />
          </div>
          <div>
            <label class="text-xs text-blueberry-700">Relation</label>
            <InputText v-model="maruconContact.relation" placeholder="e.g. Friend, Cousin" class="w-full" />
          </div>
        </div>
      </div>

      <!-- Non-Marucon Contact (Typo Fixed: nonMaruconContact) -->
      <div class="p-4 rounded-xl border border-appleCore-100 bg-appleCore-50">
        <div class="flex items-center justify-between mb-3">
          <label class="text-xs font-bold text-blueberry-800 uppercase tracking-wide">
            Do you know anyone in Japan NOT affiliated with MARUCON?
          </label>
          <ToggleSwitch v-model="hasNonMaruconContact" />
        </div>

        <div v-if="hasNonMaruconContact" class="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
          <div>
            <label class="text-xs text-blueberry-700">Name *</label>
            <InputText v-model="nonMaruconContact.name" placeholder="Full Name" class="w-full" />
          </div>
          <div>
            <label class="text-xs text-blueberry-700">Contact Number</label>
            <InputText v-model="nonMaruconContact.contact_number" placeholder="Phone / Mobile" class="w-full" />
          </div>
          <div>
            <label class="text-xs text-blueberry-700">Company Name</label>
            <InputText v-model="nonMaruconContact.company_name" placeholder="Company in Japan" class="w-full" />
          </div>
          <div>
            <label class="text-xs text-blueberry-700">Relation</label>
            <InputText v-model="nonMaruconContact.relation" placeholder="e.g. Sibling, Uncle" class="w-full" />
          </div>
        </div>
      </div>
    </div>

    <!-- ─── Navigation ───────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between gap-3 pt-2">
      <Button
        type="button"
        label="Back"
        icon="pi pi-arrow-left"
        severity="secondary"
        outlined
        @click="emit('back')"
      />
      <Button
        type="submit"
        label="Next"
        icon="pi pi-arrow-right"
        icon-pos="right"
        class="!bg-apricot-500 hover:!bg-apricot-600 !border-apricot-500 !text-white"
      />
    </div>

  </form>
</template>