<!-- src/public-apply/components/tabs/DeploymentTab.vue -->
<script setup lang="ts">
import { ref, watch } from 'vue'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import { useToast } from 'primevue/usetoast'
import Select from 'primevue/select'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import ToggleSwitch from 'primevue/toggleswitch'
import Button from 'primevue/button'

import type { DeploymentFormValues } from '@/features/applicants/schemas/applicant.schema'

const props = defineProps<{
  initialValues?: DeploymentFormValues | null
}>()

const emit = defineEmits<{
  (e: 'next', values: DeploymentFormValues): void
  (e: 'back'): void
  (e: 'validate', values: DeploymentFormValues | null): void
}>()

const toast = useToast()

// ─── Japan Contact Interface ──────────────────────────────────────────────────
interface JapanContactInput {
  name: string
  batch_no?: string
  company_name?: string
  relation?: string
  contact_number?: string
}

// ─── Contact Questionnaire State ──────────────────────────────────────────────
const initialMarucon = (props.initialValues?.japan_contacts ?? []).find(
  (c) => c.affiliation_type === 'marucon'
)
const initialNonMarucon = (props.initialValues?.japan_contacts ?? []).find(
  (c) => c.affiliation_type === 'non_marucon'
)

const hasMaruconContact = ref<boolean>(!!initialMarucon)
const maruconContact = ref<JapanContactInput>({
  name: initialMarucon?.name ?? '',
  batch_no: initialMarucon?.batch_no ?? '',
  company_name: initialMarucon?.company_name ?? '',
  relation: initialMarucon?.relation ?? '',
})

const hasNonMaruconContact = ref<boolean>(!!initialNonMarucon)
const nonMaruconContact = ref<JapanContactInput>({
  name: initialNonMarucon?.name ?? '',
  contact_number: initialNonMarucon?.contact_number ?? '',
  company_name: initialNonMarucon?.company_name ?? '',
  relation: initialNonMarucon?.relation ?? '',
})

// ─── Zod Schema with Strict Matching to Backend ───────────────────────────────
const deploymentTabSchema = z.object({
  applied_position: z.string().trim().min(1, 'Applied position is required').max(150),
  trade_test_try: z.string().nullable().optional(),
  trade_test_date: z.string().nullable().optional(),
  skill_category: z.string().nullable().optional(),
  trade_or_occupation: z.string().nullable().optional(),
  english_proficiency_pct: z
    .number({ invalid_type_error: 'English proficiency (%) is required' })
    .min(0, 'Must be at least 0%')
    .max(100, 'Cannot exceed 100%'),
  understands_basic_english: z.boolean().default(false),
  jlpt_level: z.string().nullable().optional(),
  willing_to_be_deployed: z.boolean().default(false),
  japan_deployment_ready: z.boolean().default(false),
  preferred_work_location: z.string().nullable().optional(),
  previous_japan_experience: z.boolean().default(false),
  years_japan_experience: z.number().min(0).default(0),
  has_titp_certificate: z.boolean().default(false),
  titp_occupation: z.string().nullable().optional(),
  expected_salary: z.number().nullable().optional(),
  expected_salary_currency: z.string().default('JPY'),
  current_salary: z.number().nullable().optional(),
  current_salary_currency: z.string().default('PHP'),
  japan_contacts: z.array(z.any()).default([]),
}).refine(
  (data) => {
    if (data.has_titp_certificate && (!data.titp_occupation || !data.titp_occupation.trim())) {
      return false
    }
    return true
  },
  {
    message: 'Please specify your TITP Occupation / Trade',
    path: ['titp_occupation'],
  }
)

// ─── Form Setup ───────────────────────────────────────────────────────────────
const { handleSubmit, values, setFieldValue, errors, defineField } = useForm<DeploymentFormValues>({
  validationSchema: toTypedSchema(deploymentTabSchema),
  initialValues: {
    applied_position: props.initialValues?.applied_position ?? '',
    trade_test_try: props.initialValues?.trade_test_try ?? '1st',
    trade_test_date: props.initialValues?.trade_test_date ?? null,
    skill_category: props.initialValues?.skill_category ?? null,
    trade_or_occupation: props.initialValues?.trade_or_occupation ?? null,
    english_proficiency_pct: props.initialValues?.english_proficiency_pct ?? 50,
    understands_basic_english: props.initialValues?.understands_basic_english ?? true,
    jlpt_level: props.initialValues?.jlpt_level ?? null,
    willing_to_be_deployed: props.initialValues?.willing_to_be_deployed ?? true,
    japan_deployment_ready: props.initialValues?.japan_deployment_ready ?? false,
    preferred_work_location: props.initialValues?.preferred_work_location ?? null,
    previous_japan_experience: props.initialValues?.previous_japan_experience ?? false,
    years_japan_experience: props.initialValues?.years_japan_experience ?? 0,
    has_titp_certificate: props.initialValues?.has_titp_certificate ?? false,
    titp_occupation: props.initialValues?.titp_occupation ?? null,
    expected_salary: props.initialValues?.expected_salary ?? null,
    expected_salary_currency: props.initialValues?.expected_salary_currency ?? 'JPY',
    current_salary: props.initialValues?.current_salary ?? null,
    current_salary_currency: props.initialValues?.current_salary_currency ?? 'PHP',
    japan_contacts: props.initialValues?.japan_contacts ?? [],
  },
})

const [applied_position] = defineField('applied_position')
const [english_proficiency_pct] = defineField('english_proficiency_pct')

function syncJapanContacts() {
  const contacts: NonNullable<DeploymentFormValues['japan_contacts']> = []

  if (hasMaruconContact.value && maruconContact.value.name.trim()) {
    contacts.push({
      affiliation_type: 'marucon',
      name: maruconContact.value.name.trim(),
      batch_no: maruconContact.value.batch_no?.trim() || null,
      company_name: maruconContact.value.company_name?.trim() || null,
      relation: maruconContact.value.relation?.trim() || 'Relative/Friend',
    })
  }

  if (hasNonMaruconContact.value && nonMaruconContact.value.name.trim()) {
    contacts.push({
      affiliation_type: 'non_marucon',
      name: nonMaruconContact.value.name.trim(),
      contact_number: nonMaruconContact.value.contact_number?.trim() || null,
      company_name: nonMaruconContact.value.company_name?.trim() || null,
      relation: nonMaruconContact.value.relation?.trim() || 'Relative/Friend',
    })
  }

  setFieldValue('japan_contacts', contacts)
}

watch(
  [hasMaruconContact, maruconContact, hasNonMaruconContact, nonMaruconContact],
  syncJapanContacts,
  { deep: true }
)

// ─── Dropdown Options ─────────────────────────────────────────────────────────
const tradeTestTryOptions = [
  { label: '1st Try', value: '1st' },
  { label: '2nd Try', value: '2nd' },
  { label: '3rd Try', value: '3rd' },
  { label: '4th Try', value: '4th' },
  { label: '5th Try', value: '5th' },
]

const skillCategoryOptions = [
  { label: 'Select skill category...', value: null },
  { label: 'Skilled', value: 'skilled' },
  { label: 'Semi-Skilled', value: 'semi_skilled' },
  { label: 'Unskilled', value: 'unskilled' },
]

const jlptOptions = [
  { label: 'Not tested / Unknown', value: null },
  { label: 'N1 — Advanced', value: 'N1' },
  { label: 'N2 — Upper Intermediate', value: 'N2' },
  { label: 'N3 — Intermediate', value: 'N3' },
  { label: 'N4 — Elementary', value: 'N4' },
  { label: 'N5 — Beginner', value: 'N5' },
]

const currencyOptions = [
  { label: 'JPY (¥)', value: 'JPY' },
  { label: 'PHP (₱)', value: 'PHP' },
  { label: 'USD ($)', value: 'USD' },
]

// ─── Validate emitter ─────────────────────────────────────────────────────────
watch(
  values,
  (v) => emit('validate', v as DeploymentFormValues),
  { deep: true }
)

// ─── Submit with Validation Feedback ──────────────────────────────────────────
const onInvalid = ({ errors }: any) => {
  const fieldNames = Object.keys(errors)
  let detail = 'Please check the required fields.'

  if (errors.applied_position) {
    detail = 'Applied Position is required.'
  } else if (errors.english_proficiency_pct) {
    detail = 'English Proficiency percentage is required.'
  } else if (errors.titp_occupation) {
    detail = 'TITP Occupation is required when TITP Certificate is checked.'
  }

  toast.add({
    severity: 'error',
    summary: 'Missing Required Information',
    detail,
    life: 5000,
  })
}

const onNext = handleSubmit((formValues) => {
  // Validate contact questionnaire if switches are ON
  if (hasMaruconContact.value && !maruconContact.value.name.trim()) {
    toast.add({
      severity: 'error',
      summary: 'Missing MARUCON Contact Name',
      detail: 'Please provide the name of your MARUCON affiliated relative/friend.',
      life: 5000,
    })
    return
  }

  if (hasNonMaruconContact.value && !nonMaruconContact.value.name.trim()) {
    toast.add({
      severity: 'error',
      summary: 'Missing Japan Contact Name',
      detail: 'Please provide the name of your contact person in Japan.',
      life: 5000,
    })
    return
  }

  syncJapanContacts()
  emit('next', { ...formValues, japan_contacts: values.japan_contacts } as DeploymentFormValues)
}, onInvalid)
</script>

<template>
  <form class="flex flex-col gap-6" @submit.prevent="onNext">
    <!-- ─── AIS Header & Trade Test Information ──────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-id-card text-apricot-500" />
        Applicant Trade Test &amp; Position Details (AIS Header)
      </h3>
      <p class="text-[11px] sm:text-xs text-blueberry-400 mb-4">
        Appears at the header of the Applicant Information Sheet (AIS).
      </p>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
        <!-- Applied Position (REQUIRED) -->
        <div>
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Applied Position <span class="text-red-500 font-bold">*</span>
          </label>
          <InputText
            v-model="applied_position"
            placeholder="e.g. Scaffolding, Formwork Carpenter, Rebar..."
            class="w-full text-xs sm:text-sm"
            :invalid="!!errors.applied_position"
          />
          <small v-if="errors.applied_position" class="text-red-500 text-[11px] font-semibold">
            {{ errors.applied_position }}
          </small>
        </div>

        <div>
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Trade Test Try
          </label>
          <Select
            :model-value="values.trade_test_try ?? '1st'"
            :options="tradeTestTryOptions"
            option-label="label"
            option-value="value"
            placeholder="Select try..."
            class="w-full text-xs sm:text-sm"
            @update:model-value="(v) => setFieldValue('trade_test_try', v)"
          />
        </div>

        <div>
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Trade Test Date
          </label>
          <InputText
            type="date"
            :model-value="values.trade_test_date ?? ''"
            class="w-full text-xs sm:text-sm"
            @update:model-value="(v) => setFieldValue('trade_test_date', v || null)"
          />
        </div>
      </div>
    </div>

    <!-- ─── Skill & Trade ────────────────────────────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-wrench text-apricot-500" />
        Skill &amp; Trade
      </h3>
      <p class="text-[11px] sm:text-xs text-blueberry-400 mb-4">
        Used to match applicants with Japan job orders under TITP and SSW programs.
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        <div>
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Skill Category
          </label>
          <Select
            :model-value="values.skill_category ?? null"
            :options="skillCategoryOptions"
            option-label="label"
            option-value="value"
            placeholder="Select skill category..."
            class="w-full text-xs sm:text-sm"
            show-clear
            @update:model-value="(v) => setFieldValue('skill_category', v)"
          />
        </div>

        <div>
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Trade / Occupation
          </label>
          <InputText
            :model-value="values.trade_or_occupation ?? ''"
            placeholder="e.g. Formwork Carpenter, Concrete Finisher..."
            class="w-full text-xs sm:text-sm"
            @update:model-value="(v) => setFieldValue('trade_or_occupation', v || null)"
          />
          <p class="text-[10px] text-blueberry-400 mt-1">
            Match with JITCO occupation codes for TITP/SSW job orders
          </p>
        </div>
      </div>
    </div>

    <!-- ─── Language Proficiency ─────────────────────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-comment text-apricot-500" />
        Language Proficiency
      </h3>
      <p class="text-[11px] sm:text-xs text-blueberry-400 mb-4">
        English is used as a bridge language on Japanese sites. JLPT level affects visa tier.
      </p>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
        <!-- English Proficiency (%) (REQUIRED) -->
        <div>
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            English Proficiency (%) <span class="text-red-500 font-bold">*</span>
          </label>
          <InputNumber
            v-model="english_proficiency_pct"
            :min="0"
            :max="100"
            suffix=" %"
            placeholder="e.g. 75%"
            class="w-full"
            input-class="w-full !text-xs sm:!text-sm !py-2"
            :invalid="!!errors.english_proficiency_pct"
          />
          <small v-if="errors.english_proficiency_pct" class="text-red-500 text-[11px] font-semibold">
            {{ errors.english_proficiency_pct }}
          </small>
        </div>

        <div class="flex items-center justify-between p-3.5 sm:p-4 rounded-xl bg-appleCore-50/70 border border-appleCore-100 gap-2">
          <div class="min-w-0">
            <p class="text-xs sm:text-sm font-semibold text-blueberry-800 truncate">Understands Basic English</p>
            <p class="text-[11px] text-blueberry-500 mt-0.5">Can follow site instructions</p>
          </div>
          <ToggleSwitch
            :model-value="values.understands_basic_english ?? false"
            class="shrink-0"
            @update:model-value="(v) => setFieldValue('understands_basic_english', v)"
          />
        </div>

        <div>
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            JLPT Level
          </label>
          <Select
            :model-value="values.jlpt_level ?? null"
            :options="jlptOptions"
            option-label="label"
            option-value="value"
            placeholder="Select JLPT level..."
            class="w-full text-xs sm:text-sm"
            show-clear
            @update:model-value="(v) => setFieldValue('jlpt_level', v)"
          />
          <p class="text-[10px] text-blueberry-400 mt-1">N3+ preferred for SSW construction</p>
        </div>
      </div>
    </div>

    <!-- ─── Deployment Willingness ───────────────────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-send text-apricot-500" />
        Deployment Willingness
      </h3>
      <p class="text-[11px] sm:text-xs text-blueberry-400 mb-4">
        Confirms the applicant's intent to work in Japan as a construction worker.
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        <div class="flex items-center justify-between p-3.5 sm:p-4 rounded-xl bg-appleCore-50/70 border border-appleCore-100 gap-2">
          <div class="min-w-0">
            <p class="text-xs sm:text-sm font-semibold text-blueberry-800 truncate">Willing to Work in Japan</p>
            <p class="text-[11px] text-blueberry-500 mt-0.5">Agrees to Japan deployment</p>
          </div>
          <ToggleSwitch
            :model-value="values.willing_to_be_deployed ?? false"
            class="shrink-0"
            @update:model-value="(v) => setFieldValue('willing_to_be_deployed', v)"
          />
        </div>

        <div>
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Preferred Work Location in Japan
          </label>
          <InputText
            :model-value="values.preferred_work_location ?? ''"
            placeholder="e.g. Osaka, Nagoya, Tokyo..."
            class="w-full text-xs sm:text-sm"
            @update:model-value="(v) => setFieldValue('preferred_work_location', v || null)"
          />
          <p class="text-[10px] text-blueberry-400 mt-1">Optional regional preference</p>
        </div>
      </div>
    </div>

    <!-- ─── Prior Japan Experience ───────────────────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-history text-apricot-500" />
        Prior Japan Experience
      </h3>
      <p class="text-[11px] sm:text-xs text-blueberry-400 mb-4">
        Applicants who have previously worked in Japan via other agencies.
      </p>

      <div class="flex items-center justify-between p-3.5 sm:p-4 rounded-xl bg-appleCore-50/70 border border-appleCore-100 mb-4 gap-2">
        <div class="min-w-0">
          <p class="text-xs sm:text-sm font-semibold text-blueberry-800 truncate">Previously worked in Japan</p>
          <p class="text-[11px] text-blueberry-500 mt-0.5">Via another agency or program</p>
        </div>
        <ToggleSwitch
          :model-value="values.previous_japan_experience ?? false"
          class="shrink-0"
          @update:model-value="(v) => {
            setFieldValue('previous_japan_experience', v)
            if (!v) setFieldValue('years_japan_experience', 0)
          }"
        />
      </div>

      <Transition
        enter-active-class="transition-all duration-200 ease-out"
        enter-from-class="opacity-0 -translate-y-2"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition-all duration-150 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div v-if="values.previous_japan_experience" class="mb-4">
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Total Years of Japan Work Experience
          </label>
          <InputNumber
            :model-value="values.years_japan_experience ?? 0"
            :min="1"
            :max="50"
            :step="1"
            show-buttons
            button-layout="horizontal"
            fluid
            class="w-full sm:w-48"
            input-class="!text-center !text-xs sm:!text-sm !py-2"
            suffix=" yr(s)"
            @update:model-value="(v) => setFieldValue('years_japan_experience', v ?? 1)"
          />
        </div>
      </Transition>

      <!-- TITP -->
      <div class="pt-4 border-t border-appleCore-100">
        <div class="flex items-center justify-between p-3.5 sm:p-4 rounded-xl bg-appleCore-50/70 border border-appleCore-100 mb-3 gap-2">
          <div class="min-w-0">
            <p class="text-xs sm:text-sm font-semibold text-blueberry-800 truncate">Has TITP Certificate</p>
            <p class="text-[11px] text-blueberry-500 mt-0.5">Technical Intern Training completion</p>
          </div>
          <ToggleSwitch
            :model-value="values.has_titp_certificate ?? false"
            class="shrink-0"
            @update:model-value="(v) => {
              setFieldValue('has_titp_certificate', v)
              if (!v) setFieldValue('titp_occupation', null)
            }"
          />
        </div>

        <Transition
          enter-active-class="transition-all duration-200 ease-out"
          enter-from-class="opacity-0 -translate-y-2"
          enter-to-class="opacity-100 translate-y-0"
          leave-active-class="transition-all duration-150 ease-in"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div v-if="values.has_titp_certificate">
            <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
              TITP Occupation / Trade <span class="text-red-500 font-bold">*</span>
            </label>
            <InputText
              :model-value="values.titp_occupation ?? ''"
              placeholder="e.g. Reinforcing Iron Work, Concrete Work..."
              class="w-full text-xs sm:text-sm"
              :invalid="!!errors.titp_occupation"
              @update:model-value="(v) => setFieldValue('titp_occupation', v || null)"
            />
            <small v-if="errors.titp_occupation" class="text-red-500 text-[11px] font-semibold">
              {{ errors.titp_occupation }}
            </small>
            <p class="text-[10px] text-blueberry-400 mt-1">
              Use the JITCO occupation description from their certificate
            </p>
          </div>
        </Transition>
      </div>
    </div>

    <!-- ─── Salary Expectations ──────────────────────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-money-bill text-apricot-500" />
        Salary Expectations
      </h3>
      <p class="text-[11px] sm:text-xs text-blueberry-400 mb-4">
        Expected salary defaults to JPY for Japan deployment context.
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <!-- Expected Salary -->
        <div class="flex flex-col gap-1.5">
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 uppercase tracking-wide">
            Expected Monthly Salary
          </label>
          <div class="flex items-center gap-2 w-full">
            <Select
              :model-value="values.expected_salary_currency ?? 'JPY'"
              :options="currencyOptions"
              option-label="label"
              option-value="value"
              class="w-24 sm:w-32 shrink-0 text-xs sm:text-sm"
              :pt="{
                label: { class: '!py-2 !px-2 !text-xs truncate font-medium' },
                dropdown: { class: '!w-6' }
              }"
              @update:model-value="(v) => setFieldValue('expected_salary_currency', v)"
            />
            <InputNumber
              :model-value="values.expected_salary ?? undefined"
              placeholder="0"
              :min="0"
              :max-fraction-digits="2"
              fluid
              class="flex-1 min-w-0"
              input-class="w-full !text-xs sm:!text-sm !py-2"
              @update:model-value="(v) => setFieldValue('expected_salary', v ?? null)"
            />
          </div>
        </div>

        <!-- Current Salary -->
        <div class="flex flex-col gap-1.5">
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 uppercase tracking-wide">
            Current / Present Monthly Salary
          </label>
          <div class="flex items-center gap-2 w-full">
            <Select
              :model-value="values.current_salary_currency ?? 'PHP'"
              :options="currencyOptions"
              option-label="label"
              option-value="value"
              class="w-24 sm:w-32 shrink-0 text-xs sm:text-sm"
              :pt="{
                label: { class: '!py-2 !px-2 !text-xs truncate font-medium' },
                dropdown: { class: '!w-6' }
              }"
              @update:model-value="(v) => setFieldValue('current_salary_currency', v)"
            />
            <InputNumber
              :model-value="values.current_salary ?? undefined"
              placeholder="0"
              :min="0"
              :max-fraction-digits="2"
              fluid
              class="flex-1 min-w-0"
              input-class="w-full !text-xs sm:!text-sm !py-2"
              @update:model-value="(v) => setFieldValue('current_salary', v ?? null)"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- ─── Japan Contacts Questionnaire ────────────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-users text-apricot-500" />
        Japan Contacts Questionnaire (AIS Verification)
      </h3>
      <p class="text-[11px] sm:text-xs text-blueberry-400 mb-4">
        Declare any relatives, friends, or acquaintances currently living or working in Japan.
      </p>

      <!-- 1. MARUCON Affiliated Contact -->
      <div
        class="p-4 rounded-xl border mb-4 transition-all"
        :class="hasMaruconContact && !maruconContact.name.trim() ? 'bg-amber-50/50 border-amber-300' : 'bg-appleCore-50/50 border-appleCore-100'"
      >
        <div class="flex items-center justify-between gap-2 mb-3">
          <div>
            <h4 class="text-xs sm:text-sm font-semibold text-blueberry-900">
              1. Relative / Friend Affiliated with MARUCON
            </h4>
            <p class="text-[11px] text-blueberry-500">
              Do you have a friend/relative in Japan deployed via MARUCON?
            </p>
          </div>
          <ToggleSwitch v-model="hasMaruconContact" class="shrink-0" />
        </div>

        <div v-if="hasMaruconContact" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-appleCore-100">
          <div>
            <label class="block text-[11px] font-semibold text-blueberry-700 mb-1">
              Full Name <span class="text-red-500 font-bold">*</span>
            </label>
            <InputText
              v-model="maruconContact.name"
              placeholder="Full Name"
              class="w-full text-xs sm:text-sm"
              :invalid="hasMaruconContact && !maruconContact.name.trim()"
            />
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-blueberry-700 mb-1">Batch No.</label>
            <InputText v-model="maruconContact.batch_no" placeholder="e.g. Batch 42" class="w-full text-xs sm:text-sm" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-blueberry-700 mb-1">Company</label>
            <InputText v-model="maruconContact.company_name" placeholder="Japanese Company" class="w-full text-xs sm:text-sm" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-blueberry-700 mb-1">Relation</label>
            <InputText v-model="maruconContact.relation" placeholder="e.g. Brother, Cousin, Friend" class="w-full text-xs sm:text-sm" />
          </div>
        </div>
      </div>

      <!-- 2. Non-MARUCON Contact -->
      <div
        class="p-4 rounded-xl border transition-all"
        :class="hasNonMaruconContact && !nonMaruconContact.name.trim() ? 'bg-amber-50/50 border-amber-300' : 'bg-appleCore-50/50 border-appleCore-100'"
      >
        <div class="flex items-center justify-between gap-2 mb-3">
          <div>
            <h4 class="text-xs sm:text-sm font-semibold text-blueberry-900">
              2. Relative / Friend NOT Affiliated with MARUCON
            </h4>
            <p class="text-[11px] text-blueberry-500">
              Do you have a friend/relative in Japan deployed via another agency/visa?
            </p>
          </div>
          <ToggleSwitch v-model="hasNonMaruconContact" class="shrink-0" />
        </div>

        <div v-if="hasNonMaruconContact" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-appleCore-100">
          <div>
            <label class="block text-[11px] font-semibold text-blueberry-700 mb-1">
              Full Name <span class="text-red-500 font-bold">*</span>
            </label>
            <InputText
              v-model="nonMaruconContact.name"
              placeholder="Full Name"
              class="w-full text-xs sm:text-sm"
              :invalid="hasNonMaruconContact && !nonMaruconContact.name.trim()"
            />
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-blueberry-700 mb-1">Contact No.</label>
            <InputText v-model="nonMaruconContact.contact_number" placeholder="+81 ... / +63 ..." class="w-full text-xs sm:text-sm" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-blueberry-700 mb-1">Company</label>
            <InputText v-model="nonMaruconContact.company_name" placeholder="Japanese Company" class="w-full text-xs sm:text-sm" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-blueberry-700 mb-1">Relation</label>
            <InputText v-model="nonMaruconContact.relation" placeholder="e.g. Sister, Uncle, Friend" class="w-full text-xs sm:text-sm" />
          </div>
        </div>
      </div>
    </div>

    <!-- ─── Navigation ───────────────────────────────────────────────────────── -->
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

      <div class="flex items-center gap-2 sm:gap-3">
        <span class="text-[11px] sm:text-xs text-blueberry-400 italic hidden sm:inline">AIS screening details</span>
        <Button
          type="submit"
          label="Next"
          icon="pi pi-arrow-right"
          icon-pos="right"
          size="small"
          class="!bg-apricot-500 hover:!bg-apricot-600 !border-apricot-500 !text-white"
        />
      </div>
    </div>
  </form>
</template>