<!-- src/public-apply/components/tabs/ReviewTab.vue -->
<script setup lang="ts">
import Button from 'primevue/button'
import type {
  PersonalFormValues,
  PhysicalAddressFormValues,
  DocumentsFormValues,
  DeploymentFormValues,
  FamilyFormValues,
  LifestyleFormValues,
  EducationEntryValues,
  EmploymentEntryValues,
  TattooEntryValues,
} from '@/features/applicants/schemas/applicant.schema'

const props = defineProps<{
  personal: PersonalFormValues | null
  physical: PhysicalAddressFormValues | null
  documents: DocumentsFormValues | null
  deployment: DeploymentFormValues | null
  family: FamilyFormValues | null
  lifestyle: LifestyleFormValues | null
  educations: EducationEntryValues[]
  employments: EmploymentEntryValues[]
  tattoos: TattooEntryValues[]
  loading?: boolean
  hasErrors?: boolean
  invalidSteps?: Array<{ key: string; label: string }>
}>()

const emit = defineEmits<{
  (e: 'submit'): void
  (e: 'back'): void
  (e: 'go-to', stepIndex: number): void
}>()

// Step indices mapping for public apply wizard
const stepKeyMap: Record<string, number> = {
  personal: 0,
  physical: 1,
  documents: 2,
  deployment: 3,
  family: 4,
  lifestyle: 5,
  education: 6,
  employment: 7,
  tattoos: 8,
}

function getStepIndex(key: string): number {
  return stepKeyMap[key] ?? 0
}

function displayVal(val: any, fallback = '—'): string {
  if (val === null || val === undefined || val === '') return fallback
  return String(val)
}

function displayBool(val: any): string {
  if (val === true || val === 'true' || val === 1 || val === '1') return 'Yes'
  if (val === false || val === 'false' || val === 0 || val === '0') return 'No'
  return '—'
}

function displayCurrency(amount: any, currency = 'PHP'): string {
  if (amount === null || amount === undefined || amount === '') return '—'
  const num = Number(amount)
  if (isNaN(num)) return '—'
  return `${currency} ${num.toLocaleString()}`
}

function formatEduLevel(level: string | null | undefined): string {
  if (!level) return '—'
  const map: Record<string, string> = {
    elementary: 'Elementary',
    junior_high_school: 'Junior High School',
    senior_high_school: 'Senior High School',
    high_school: 'High School',
    vocational: 'Vocational / Tech',
    college: 'College / University',
    post_graduate: 'Post Graduate',
  }
  return map[level] || level.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function getEduRemark(edu: EducationEntryValues): string {
  if (edu.remarks && edu.remarks.trim()) {
    return edu.remarks.trim().toUpperCase()
  }
  if (edu.education_status) {
    return String(edu.education_status).toUpperCase()
  }
  return 'GRADUATED'
}

function getEduRemarkBadgeClass(remark: string): string {
  const norm = remark.toUpperCase()
  if (norm.includes('GRADUATE') && !norm.includes('UNDER')) {
    return 'bg-green-50 text-green-700 border border-green-200'
  }
  if (norm.includes('UNDERGRADUATE')) {
    return 'bg-amber-50 text-amber-700 border border-amber-200'
  }
  if (norm.includes('ONGOING')) {
    return 'bg-blue-50 text-blue-700 border border-blue-200'
  }
  return 'bg-blueberry-50 text-blueberry-700 border border-blueberry-200'
}

function formatWorkPeriod(emp: EmploymentEntryValues): string {
  const start = emp.date_started || '—'
  const end = emp.is_current ? 'Present' : (emp.date_ended || '—')
  return `${start} – ${end}`
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="bg-apricot-50 border border-apricot-200 rounded-2xl p-4 text-sm text-apricot-900">
      Please review all your details carefully before submitting your application.
    </div>

    <!-- ⛔ Error Alert -->
    <div v-if="props.hasErrors && props.invalidSteps?.length"
      class="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-2xl">
      <i class="pi pi-times-circle text-red-500 text-xl mt-0.5" />
      <div class="flex-1">
        <h4 class="text-sm font-semibold text-red-800">Cannot submit — please fix errors first</h4>
        <p class="text-xs text-red-600 mt-1">
          The following {{ props.invalidSteps.length }} step{{ props.invalidSteps.length > 1 ? 's contain' : ' contains'
          }} invalid or missing required fields:
        </p>
        <div class="flex flex-wrap gap-2 mt-2">
          <button v-for="step in props.invalidSteps" :key="step.key" type="button"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white text-red-700 rounded-lg text-xs font-medium border border-red-200 hover:bg-red-100 transition-colors"
            @click="emit('go-to', getStepIndex(step.key))">
            <i class="pi pi-arrow-right text-[10px]" />
            {{ step.label }}
          </button>
        </div>
      </div>
    </div>

    <!-- 1️⃣ Personal Summary -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-5 space-y-3">
      <div class="flex justify-between items-center border-b border-appleCore-100 pb-2">
        <h4 class="font-serif font-bold text-blueberry-900">Personal Information</h4>
        <button type="button" class="text-xs text-apricot-600 font-semibold hover:underline" @click="emit('go-to', 0)">
          Edit
        </button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-sm">
        <div class="sm:col-span-2">
          <span class="text-xs text-blueberry-400 block">Full Name</span>
          <strong class="text-blueberry-900">
            {{ props.personal?.first_name }} {{ props.personal?.middle_name ? props.personal.middle_name + ' ' : '' }}{{
              props.personal?.last_name }} {{ props.personal?.suffix ?? '' }}
          </strong>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Email</span>
          <span class="font-medium">{{ displayVal(props.personal?.email) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Mobile</span>
          <span class="font-medium">{{ displayVal((props.personal as any)?.mobile) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Phone</span>
          <span class="font-medium">{{ displayVal(props.personal?.phone) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Gender</span>
          <span class="capitalize font-medium">{{ displayVal(props.personal?.gender) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Civil Status</span>
          <span class="capitalize font-medium">{{ displayVal(props.personal?.civil_status) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Date of Birth</span>
          <span class="font-medium">{{ displayVal(props.personal?.date_of_birth) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Religion</span>
          <span class="font-medium">{{ displayVal((props.personal as any)?.religion) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Children</span>
          <span class="font-medium">{{ props.personal?.number_of_children ?? 0 }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Nationality</span>
          <span class="font-medium">{{ displayVal(props.personal?.nationality, 'Filipino') }}</span>
        </div>
        <div class="sm:col-span-2 md:col-span-4">
          <span class="text-xs text-blueberry-400 block">Facebook Profile</span>
          <a v-if="(props.personal as any)?.facebook_url" :href="(props.personal as any).facebook_url" target="_blank"
            rel="noopener" class="text-blue-600 hover:underline inline-flex items-center gap-1 font-medium truncate">
            <i class="pi pi-facebook text-xs" />{{ (props.personal as any).facebook_url }}
          </a>
          <span v-else class="text-blueberry-400">—</span>
        </div>
      </div>
    </div>


    <!-- 2️⃣ Physical & Address Summary -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-5 space-y-3">
      <div class="flex justify-between items-center border-b border-appleCore-100 pb-2">
        <h4 class="font-serif font-bold text-blueberry-900">Physical & Address</h4>
        <button type="button" class="text-xs text-apricot-600 font-semibold hover:underline" @click="emit('go-to', 1)">
          Edit
        </button>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
        <div>
          <span class="text-xs text-blueberry-400 block">Height</span>
          <span class="font-medium">{{ props.physical?.height_cm ? `${props.physical.height_cm} cm` : '—' }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Weight</span>
          <span class="font-medium">{{ props.physical?.weight_kg ? `${props.physical.weight_kg} kg` : '—' }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Blood Type</span>
          <span class="font-medium">{{ displayVal(props.physical?.blood_type) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Dominant Hand</span>
          <span class="capitalize font-medium">{{ displayVal(props.physical?.dominant_hand) }}</span>
        </div>
        <div class="col-span-2">
          <span class="text-xs text-blueberry-400 block">Current Address</span>
          <span class="font-medium">{{ displayVal(props.physical?.current_address) }}</span>
        </div>
        <div class="col-span-2">
          <span class="text-xs text-blueberry-400 block">Permanent Address</span>
          <span class="font-medium">{{ displayVal(props.physical?.permanent_address, 'Same as current') }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">City</span>
          <span class="font-medium">{{ displayVal(props.physical?.city) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Province</span>
          <span class="font-medium">{{ displayVal(props.physical?.province) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Postal Code</span>
          <span class="font-medium">{{ displayVal(props.physical?.postal_code) }}</span>
        </div>
      </div>
    </div>
    <!-- 3️⃣ Identification Documents Summary -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-5 space-y-3">
      <div class="flex justify-between items-center border-b border-appleCore-100 pb-2">
        <h4 class="font-serif font-bold text-blueberry-900">Identification Documents</h4>
        <button type="button" class="text-xs text-apricot-600 font-semibold hover:underline" @click="emit('go-to', 2)">
          Edit
        </button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
        <div>
          <span class="text-xs text-blueberry-400 block">Passport Number</span>
          <span class="font-mono font-medium text-apricot-600">{{ displayVal(props.documents?.passport_number) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Passport Expiry</span>
          {{ displayVal(props.documents?.passport_expiry) }}
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">SSS Number</span>
          <span class="font-mono">{{ displayVal(props.documents?.sss_number) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">TIN Number</span>
          <span class="font-mono">{{ displayVal(props.documents?.tin_number) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">PhilHealth Number</span>
          <span class="font-mono">{{ displayVal(props.documents?.philhealth_number) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Pag-IBIG Number</span>
          <span class="font-mono">{{ displayVal(props.documents?.pagibig_number) }}</span>
        </div>
      </div>
    </div>

    <!-- 4️⃣ Deployment Summary -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-5 space-y-3">
      <div class="flex justify-between items-center border-b border-appleCore-100 pb-2">
        <h4 class="font-serif font-bold text-blueberry-900">Job & Deployment Preference</h4>
        <button type="button" class="text-xs text-apricot-600 font-semibold hover:underline" @click="emit('go-to', 3)">
          Edit
        </button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-sm">
        <div>
          <span class="text-xs text-blueberry-400 block">Trade / Occupation</span>
          {{ displayVal(props.deployment?.trade_or_occupation, 'None specified') }}
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Skill Category</span>
          <span class="capitalize">{{ displayVal(props.deployment?.skill_category?.replace('_', '-')) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">JLPT Level</span>
          {{ displayVal(props.deployment?.jlpt_level, 'None') }}
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Willing to Deploy</span>
          {{ displayBool(props.deployment?.willing_to_be_deployed) }}
        </div>
      </div>
    </div>

    <!-- 5️⃣ Family & Emergency Contact Summary -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-5 space-y-3">
      <div class="flex justify-between items-center border-b border-appleCore-100 pb-2">
        <h4 class="font-serif font-bold text-blueberry-900">Family & Emergency Contact</h4>
        <button type="button" class="text-xs text-apricot-600 font-semibold hover:underline" @click="emit('go-to', 4)">
          Edit
        </button>
      </div>
      <div v-if="props.family" class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
        <div>
          <span class="text-xs text-blueberry-400 block">Father</span>
          <p class="font-medium">{{ displayVal(props.family.father_name) }}</p>
          <p class="text-xs text-blueberry-500">{{ displayVal(props.family.father_occupation) }}</p>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Mother</span>
          <p class="font-medium">{{ displayVal(props.family.mother_name) }}</p>
          <p class="text-xs text-blueberry-500">{{ displayVal(props.family.mother_occupation) }}</p>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Spouse</span>
          <p class="font-medium">{{ displayVal(props.family.spouse_name) }}</p>
          <p class="text-xs text-blueberry-500">{{ displayVal(props.family.spouse_occupation) }}</p>
        </div>
        <div class="sm:col-span-3 pt-2 border-t border-appleCore-100">
          <span class="text-xs text-red-600 block font-semibold uppercase tracking-wider">Emergency Contact</span>
          <p class="font-bold text-blueberry-900">
            {{ displayVal(props.family.emergency_contact_name) }}
            <span class="font-normal text-xs text-blueberry-500 ml-1">({{
              displayVal(props.family.emergency_contact_relationship) }})</span>
          </p>
          <p class="text-xs text-red-700 font-medium mt-0.5"><i class="pi pi-phone mr-1" />{{
            displayVal(props.family.emergency_contact_phone) }}</p>
        </div>
      </div>
      <p v-else class="text-blueberry-400 text-sm italic">Not filled yet (Optional)</p>
    </div>

    <!-- 6️⃣ Lifestyle Summary -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-5 space-y-3">
      <div class="flex justify-between items-center border-b border-appleCore-100 pb-2">
        <h4 class="font-serif font-bold text-blueberry-900">Lifestyle & Health</h4>
        <button type="button" class="text-xs text-apricot-600 font-semibold hover:underline" @click="emit('go-to', 5)">
          Edit
        </button>
      </div>
      <div v-if="props.lifestyle" class="flex flex-wrap gap-2 text-sm">
        <span v-if="props.lifestyle.is_smoking"
          class="px-3 py-1 bg-orange-50 text-orange-800 rounded-full border border-orange-200 text-xs">
          🚬 Smoking
        </span>
        <span v-if="props.lifestyle.is_drinking_alcohol"
          class="px-3 py-1 bg-blue-50 text-blue-800 rounded-full border border-blue-200 text-xs">
          🍺 Drinking
        </span>
        <span v-if="props.lifestyle.has_medical_condition"
          class="px-3 py-1 bg-red-50 text-red-800 rounded-full border border-red-200 text-xs font-semibold">
          🏥 Medical Condition
        </span>
        <span v-if="props.lifestyle.has_allergies"
          class="px-3 py-1 bg-yellow-50 text-yellow-800 rounded-full border border-yellow-200 text-xs font-semibold">
          ⚠️ Allergies
        </span>
        <span
          v-if="!props.lifestyle.is_smoking && !props.lifestyle.is_drinking_alcohol && !props.lifestyle.has_medical_condition && !props.lifestyle.has_allergies"
          class="text-blueberry-400 italic text-xs">
          No notable health or lifestyle concerns
        </span>
      </div>
    </div>

    <!-- 7️⃣ Education Summary -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-5 space-y-3">
      <div class="flex justify-between items-center border-b border-appleCore-100 pb-2">
        <div class="flex items-center gap-2">
          <h4 class="font-serif font-bold text-blueberry-900">Education History</h4>
          <span class="px-2 py-0.5 text-xs font-semibold rounded-full bg-appleCore-100 text-blueberry-700">
            {{ props.educations.length }}
          </span>
        </div>
        <button type="button" class="text-xs text-apricot-600 font-semibold hover:underline" @click="emit('go-to', 6)">
          Edit
        </button>
      </div>
      <div v-if="props.educations.length > 0" class="space-y-2">
        <div v-for="(edu, idx) in props.educations" :key="idx"
          class="p-3 rounded-xl bg-appleCore-50/60 border border-appleCore-100 text-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <p class="font-semibold text-blueberry-900">{{ formatEduLevel(edu.education_level) }} — {{
              displayVal(edu.school_name) }}</p>
            <p v-if="edu.course" class="text-xs text-blueberry-500">{{ edu.course }}</p>
            <p class="text-xs text-blueberry-400 font-mono mt-0.5">{{ edu.year_started || '—' }} – {{ edu.year_ended ||
              'Present' }}</p>
          </div>
          <span class="px-2.5 py-0.5 text-xs font-semibold rounded-md uppercase tracking-wide"
            :class="getEduRemarkBadgeClass(getEduRemark(edu))">
            {{ getEduRemark(edu) }}
          </span>
        </div>
      </div>
      <p v-else class="text-blueberry-400 text-sm italic">No education records added</p>
    </div>

    <!-- 8️⃣ Work Experience Summary -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-5 space-y-3">
      <div class="flex justify-between items-center border-b border-appleCore-100 pb-2">
        <div class="flex items-center gap-2">
          <h4 class="font-serif font-bold text-blueberry-900">Work Experience</h4>
          <span class="px-2 py-0.5 text-xs font-semibold rounded-full bg-appleCore-100 text-blueberry-700">
            {{ props.employments.length }}
          </span>
        </div>
        <button type="button" class="text-xs text-apricot-600 font-semibold hover:underline" @click="emit('go-to', 7)">
          Edit
        </button>
      </div>
      <div v-if="props.employments.length > 0" class="space-y-2">
        <div v-for="(emp, idx) in props.employments" :key="idx"
          class="p-3 rounded-xl bg-appleCore-50/60 border border-appleCore-100 text-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <p class="font-semibold text-blueberry-900">{{ displayVal(emp.company_name) }}</p>
            <p class="text-xs text-blueberry-600">{{ displayVal(emp.position) }} <span v-if="emp.country">({{
              emp.country }})</span></p>
            <p class="text-xs text-blueberry-400 font-mono mt-0.5">{{ formatWorkPeriod(emp) }}</p>
          </div>
          <span v-if="emp.salary"
            class="text-xs font-medium text-blueberry-700 bg-white px-2.5 py-1 rounded-md border border-appleCore-200">
            {{ displayCurrency(emp.salary, emp.salary_currency ?? 'PHP') }}
          </span>
        </div>
      </div>
      <p v-else class="text-blueberry-400 text-sm italic">No prior work experience reported</p>
    </div>

    <!-- 9️⃣ Tattoos Summary -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-5 space-y-3">
      <div class="flex justify-between items-center border-b border-appleCore-100 pb-2">
        <div class="flex items-center gap-2">
          <h4 class="font-serif font-bold text-blueberry-900">Tattoo Records</h4>
          <span class="px-2 py-0.5 text-xs font-semibold rounded-full bg-appleCore-100 text-blueberry-700">
            {{ props.tattoos.length }}
          </span>
        </div>
        <button type="button" class="text-xs text-apricot-600 font-semibold hover:underline" @click="emit('go-to', 8)">
          Edit
        </button>
      </div>
      <div v-if="props.tattoos.length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
        <div v-for="(tat, idx) in props.tattoos" :key="idx"
          class="p-2.5 rounded-lg bg-appleCore-50 border border-appleCore-100">
          <span class="font-semibold text-blueberry-800">{{ displayVal(tat.location) }}</span>
          <span class="text-xs ml-2 text-blueberry-500">({{ tat.is_visible ? 'Visible' : 'Hidden' }})</span>
          <p v-if="tat.description" class="text-xs text-blueberry-600 italic mt-0.5">"{{ tat.description }}"</p>
        </div>
      </div>
      <p v-else class="text-blueberry-400 text-sm italic">No tattoos reported</p>
    </div>

    <!-- Actions -->
    <div class="flex items-center justify-between pt-4 border-t border-appleCore-100">
      <Button label="Back" icon="pi pi-arrow-left" severity="secondary" outlined @click="emit('back')" />
      <Button :label="props.hasErrors ? 'Fix Errors First' : 'Submit Application'"
        :icon="props.hasErrors ? 'pi pi-lock' : 'pi pi-check'" icon-pos="right" :loading="props.loading"
        :disabled="props.loading || props.hasErrors" :class="props.hasErrors
          ? '!bg-red-50 !border-red-200 !text-red-600 !px-8 !py-3 !rounded-xl font-bold cursor-not-allowed'
          : '!bg-apricot-500 hover:!bg-apricot-600 !border-apricot-500 !text-white !px-8 !py-3 !rounded-xl font-bold'
          " @click="emit('submit')" />
    </div>
  </div>
</template>