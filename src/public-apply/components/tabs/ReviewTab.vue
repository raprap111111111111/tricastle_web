<!-- src/public-apply/components/tabs/ReviewTab.vue -->
<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import Button from 'primevue/button'
import type {
  PhysicalAddressFormValues,
  DocumentsFormValues,
  DeploymentFormValues,
  FamilyFormValues,
  LifestyleFormValues,
  EducationEntryValues,
  EmploymentEntryValues,
  TattooEntryValues,
} from '@/features/applicants/schemas/applicant.schema'
import type { PublicPersonalFormValues } from '@/public-apply/components/tabs/PersonalTab.vue'

const props = defineProps<{
  personal: PublicPersonalFormValues | Record<string, any> | null
  physical: PhysicalAddressFormValues | Record<string, any> | null
  documents: DocumentsFormValues | Record<string, any> | null
  deployment: DeploymentFormValues | Record<string, any> | null
  family: FamilyFormValues | Record<string, any> | null
  lifestyle: LifestyleFormValues | Record<string, any> | null
  educations: EducationEntryValues[] | any[]
  employments: EmploymentEntryValues[] | any[]
  tattoos: TattooEntryValues[] | any[]
  loading?: boolean
  hasErrors?: boolean
  invalidSteps?: Array<{ key: string; label: string }>
}>()

const emit = defineEmits<{
  (e: 'submit'): void
  (e: 'back'): void
  (e: 'go-to', stepIndex: number): void
  (e: 'edit', stepIndex: number): void
}>()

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

// ─── Multi-Format Photo & File Resolution ─────────────────────
const photoFile = computed<File | null>(() => {
  const doc = props.documents as any
  if (!doc) return null
  if (doc.id_photo instanceof File) return doc.id_photo
  if (doc.id_photo_file instanceof File) return doc.id_photo_file
  if (doc.photo instanceof File) return doc.photo
  return null
})

const biodataFile = computed<File | null>(() => {
  const doc = props.documents as any
  if (!doc) return null
  if (doc.biodata_file instanceof File) return doc.biodata_file
  return null
})

const photoPreviewUrl = ref<string | null>(null)

watchEffect((onCleanup) => {
  const doc = props.documents as any
  if (!doc) {
    photoPreviewUrl.value = null
    return
  }

  // 1. If File / Blob instance is present
  const fileObj =
    doc.id_photo instanceof File || doc.id_photo instanceof Blob
      ? doc.id_photo
      : doc.id_photo_file instanceof File || doc.id_photo_file instanceof Blob
        ? doc.id_photo_file
        : null

  if (fileObj) {
    const objectUrl = URL.createObjectURL(fileObj)
    photoPreviewUrl.value = objectUrl
    onCleanup(() => URL.revokeObjectURL(objectUrl))
    return
  }

  // 2. If already a string URL (Base64, Blob URL, or HTTP path)
  const stringCandidates = [
    doc.id_photo,
    doc.id_photo_file,
    doc.id_photo_url,
    doc.photo_url,
    doc.id_photo_preview,
    doc.photo_preview,
  ]

  const matchedString = stringCandidates.find(
    (c) =>
      typeof c === 'string' &&
      c.length > 0 &&
      (c.startsWith('blob:') || c.startsWith('data:') || c.startsWith('http') || c.startsWith('/'))
  )

  photoPreviewUrl.value = matchedString ?? null
})

// ─── Display Helpers ──────────────────────────────────────────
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

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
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

function getEduRemark(edu: any): string {
  if (edu.remarks && String(edu.remarks).trim()) {
    return String(edu.remarks).trim().toUpperCase()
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

function formatWorkPeriod(emp: any): string {
  const start = emp.date_started || emp.start_date || '—'
  const end = emp.is_current ? 'Present' : emp.date_ended || emp.end_date || '—'
  return `${start} – ${end}`
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- Notice Banner -->
    <div
      class="bg-apricot-50 border border-apricot-200 rounded-2xl p-4 text-sm text-apricot-900 flex items-center justify-between"
    >
      <div class="flex items-center gap-2">
        <i class="pi pi-info-circle text-apricot-600 text-lg" />
        <span>Please review all your details carefully before submitting your application.</span>
      </div>
      <span
        class="text-xs font-semibold text-apricot-700 bg-white px-2.5 py-1 rounded-full border border-apricot-200"
      >
        Review Mode
      </span>
    </div>

    <!-- ⛔ Error Alert Banner -->
    <div
      v-if="props.hasErrors && props.invalidSteps?.length"
      class="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-2xl"
    >
      <i class="pi pi-times-circle text-red-500 text-xl mt-0.5" />
      <div class="flex-1">
        <h4 class="text-sm font-semibold text-red-800">Cannot submit — please fix errors first</h4>
        <p class="text-xs text-red-600 mt-1">
          The following {{ props.invalidSteps.length }} step{{
            props.invalidSteps.length > 1 ? 's contain' : ' contains'
          }}
          invalid or missing required fields:
        </p>
        <div class="flex flex-wrap gap-2 mt-2">
          <button
            v-for="step in props.invalidSteps"
            :key="step.key"
            type="button"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white text-red-700 rounded-lg text-xs font-medium border border-red-200 hover:bg-red-100 transition-colors"
            @click="emit('go-to', getStepIndex(step.key))"
          >
            <i class="pi pi-arrow-right text-[10px]" />
            {{ step.label }}
          </button>
        </div>
      </div>
    </div>

    <!-- 📸 Profile Card with 2x2 ID Photo -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-5 shadow-sm">
      <div class="flex flex-col sm:flex-row items-center sm:items-start gap-5">
        <!-- 2x2 Photo Preview -->
        <div class="relative shrink-0">
          <div
            class="w-32 h-32 rounded-xl border-2 border-dashed border-appleCore-200 bg-appleCore-50 overflow-hidden flex items-center justify-center shadow-inner"
          >
            <img
              v-if="photoPreviewUrl"
              :src="photoPreviewUrl"
              alt="2x2 ID Photo"
              class="w-full h-full object-cover"
            />
            <div v-else class="text-center p-3 text-red-500">
              <i class="pi pi-image text-3xl mb-1 text-red-400" />
              <p class="text-[11px] font-bold leading-tight">No 2x2 Photo Attached</p>
            </div>
          </div>
          <button
            type="button"
            class="mt-1.5 text-xs text-apricot-600 hover:underline block text-center w-full font-semibold cursor-pointer"
            @click="emit('go-to', 2)"
          >
            {{ photoPreviewUrl ? 'Change Photo' : 'Upload Photo *' }}
          </button>
        </div>

        <!-- Header Info -->
        <div class="flex-1 text-center sm:text-left space-y-1">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h3 class="text-xl font-serif font-bold text-blueberry-900">
              {{ props.personal?.first_name }}
              {{ props.personal?.middle_name ? props.personal.middle_name + ' ' : ''
              }}{{ props.personal?.last_name }}
              {{ props.personal?.suffix ?? '' }}
            </h3>
            <button
              type="button"
              class="text-xs text-apricot-600 font-semibold hover:underline cursor-pointer"
              @click="emit('go-to', 0)"
            >
              Edit Personal Info
            </button>
          </div>

          <p class="text-sm font-medium text-apricot-600">
            Applying for:
            <strong class="text-blueberry-900">{{
              displayVal(props.deployment?.applied_position, 'General Applicant')
            }}</strong>
          </p>

          <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-2 text-xs">
            <span class="px-2.5 py-1 bg-appleCore-50 text-blueberry-700 rounded-md border border-appleCore-200">
              <i class="pi pi-envelope mr-1 text-blueberry-400" />{{ displayVal(props.personal?.email) }}
            </span>
            <span class="px-2.5 py-1 bg-appleCore-50 text-blueberry-700 rounded-md border border-appleCore-200">
              <i class="pi pi-phone mr-1 text-blueberry-400" />{{ displayVal((props.personal as any)?.mobile) }}
            </span>
            <span
              class="px-2.5 py-1 bg-appleCore-50 text-blueberry-700 rounded-md border border-appleCore-200 capitalize"
            >
              {{ displayVal(props.personal?.gender) }} • {{ displayVal(props.personal?.civil_status) }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 1️⃣ Personal Summary -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-5 space-y-3">
      <div class="flex justify-between items-center border-b border-appleCore-100 pb-2">
        <h4 class="font-serif font-bold text-blueberry-900">Personal Information</h4>
        <button
          type="button"
          class="text-xs text-apricot-600 font-semibold hover:underline cursor-pointer"
          @click="emit('go-to', 0)"
        >
          Edit
        </button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-sm">
        <div>
          <span class="text-xs text-blueberry-400 block">Date of Birth</span>
          <span class="font-medium">{{ displayVal(props.personal?.date_of_birth) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Birthplace</span>
          <span class="font-medium">{{ displayVal((props.personal as any)?.birthplace) }}</span>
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
        <div>
          <span class="text-xs text-blueberry-400 block">Landline Phone</span>
          <span class="font-medium">{{ displayVal(props.personal?.phone) }}</span>
        </div>
        <div class="sm:col-span-2">
          <span class="text-xs text-blueberry-400 block">Facebook Profile</span>
          <a
            v-if="(props.personal as any)?.facebook_url"
            :href="(props.personal as any).facebook_url"
            target="_blank"
            rel="noopener"
            class="text-blue-600 hover:underline inline-flex items-center gap-1 font-medium truncate"
          >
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
        <button
          type="button"
          class="text-xs text-apricot-600 font-semibold hover:underline cursor-pointer"
          @click="emit('go-to', 1)"
        >
          Edit
        </button>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
        <div>
          <span class="text-xs text-blueberry-400 block">Height</span>
          <span class="font-medium">{{
            props.physical?.height_cm ? `${props.physical.height_cm} cm` : '—'
          }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Weight</span>
          <span class="font-medium">{{
            props.physical?.weight_kg ? `${props.physical.weight_kg} kg` : '—'
          }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Blood Type</span>
          <span class="text-red-600 font-bold">{{ displayVal(props.physical?.blood_type) }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Dominant Hand</span>
          <span class="capitalize font-medium">{{
            displayVal(props.physical?.dominant_hand || (props.physical as any)?.handedness)
          }}</span>
        </div>
        <div class="col-span-2">
          <span class="text-xs text-blueberry-400 block">Current Address</span>
          <span class="font-medium">{{
            displayVal(props.physical?.current_address || (props.physical as any)?.present_address_street)
          }}</span>
        </div>
        <div class="col-span-2">
          <span class="text-xs text-blueberry-400 block">Permanent Address</span>
          <span class="font-medium">{{
            displayVal(
              props.physical?.permanent_address || (props.physical as any)?.permanent_address_street,
              'Same as current'
            )
          }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">City</span>
          <span class="font-medium">{{
            displayVal(props.physical?.city || (props.physical as any)?.present_address_city)
          }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Province</span>
          <span class="font-medium">{{
            displayVal(props.physical?.province || (props.physical as any)?.present_address_province)
          }}</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Postal Code</span>
          <span class="font-medium">{{
            displayVal(props.physical?.postal_code || (props.physical as any)?.present_address_postal_code)
          }}</span>
        </div>
      </div>
    </div>

    <!-- 3️⃣ Identification Documents Summary -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-5 space-y-3">
      <div class="flex justify-between items-center border-b border-appleCore-100 pb-2">
        <h4 class="font-serif font-bold text-blueberry-900">Identification & Uploaded Documents</h4>
        <button
          type="button"
          class="text-xs text-apricot-600 font-semibold hover:underline cursor-pointer"
          @click="emit('go-to', 2)"
        >
          Edit
        </button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
        <div>
          <span class="text-xs text-blueberry-400 block">2x2 ID Photo</span>
          <span v-if="photoFile" class="font-medium text-green-700 inline-flex items-center gap-1">
            <i class="pi pi-check-circle" /> {{ photoFile.name }} ({{ formatFileSize(photoFile.size) }})
          </span>
          <span v-else-if="photoPreviewUrl" class="font-medium text-green-700 inline-flex items-center gap-1">
            <i class="pi pi-check-circle" /> 2x2 Photo Attached
          </span>
          <span v-else class="text-red-500 font-bold">Missing required photo *</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Biodata / Resume File</span>
          <span v-if="biodataFile" class="font-medium text-blueberry-800 inline-flex items-center gap-1">
            <i class="pi pi-file" /> {{ biodataFile.name }}
          </span>
          <span v-else class="text-blueberry-400">None attached</span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Passport Number</span>
          <span class="font-mono font-medium text-apricot-600">{{
            displayVal(props.documents?.passport_number)
          }}</span>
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

    <!-- 4️⃣ Deployment & Japan Questionnaire Summary -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-5 space-y-3">
      <div class="flex justify-between items-center border-b border-appleCore-100 pb-2">
        <h4 class="font-serif font-bold text-blueberry-900">Job, Language & Japan Deployment</h4>
        <button
          type="button"
          class="text-xs text-apricot-600 font-semibold hover:underline cursor-pointer"
          @click="emit('go-to', 3)"
        >
          Edit
        </button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-sm">
        <div>
          <span class="text-xs text-blueberry-400 block">Trade / Occupation</span>
          {{ displayVal(props.deployment?.trade_or_occupation, 'None specified') }}
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">English Proficiency</span>
          <strong class="text-blueberry-900">{{ props.deployment?.english_proficiency_pct ?? 0 }}%</strong>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">JLPT Level</span>
          {{ displayVal(props.deployment?.jlpt_level, 'None') }}
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Willing to Deploy</span>
          {{ displayBool(props.deployment?.willing_to_be_deployed) }}
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Previous Japan Exp.</span>
          {{ displayBool(props.deployment?.previous_japan_experience) }}
          <span v-if="props.deployment?.previous_japan_experience" class="text-xs text-blueberry-500">
            ({{ props.deployment?.years_japan_experience }} yrs)
          </span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">TITP Certificate</span>
          {{ displayBool(props.deployment?.has_titp_certificate) }}
          <span v-if="props.deployment?.has_titp_certificate" class="text-xs text-blueberry-500">
            ({{ displayVal(props.deployment?.titp_occupation) }})
          </span>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">SSW Eligible</span>
          {{ displayBool(props.deployment?.ssw_eligible) }}
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Expected Salary</span>
          {{
            displayCurrency(
              props.deployment?.expected_salary,
              props.deployment?.expected_salary_currency ?? 'JPY'
            )
          }}
        </div>
      </div>
    </div>

    <!-- 5️⃣ Family & Emergency Contact Summary -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-5 space-y-3">
      <div class="flex justify-between items-center border-b border-appleCore-100 pb-2">
        <h4 class="font-serif font-bold text-blueberry-900">Family & Emergency Contact</h4>
        <button
          type="button"
          class="text-xs text-apricot-600 font-semibold hover:underline cursor-pointer"
          @click="emit('go-to', 4)"
        >
          Edit
        </button>
      </div>
      <div v-if="props.family" class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
        <div>
          <span class="text-xs text-blueberry-400 block">Father</span>
          <p class="font-medium">
            {{ displayVal(props.family.father_name || (props.family as any).father_full_name) }}
          </p>
          <p class="text-xs text-blueberry-500">{{ displayVal(props.family.father_occupation) }}</p>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Mother</span>
          <p class="font-medium">
            {{ displayVal(props.family.mother_name || (props.family as any).mother_full_name) }}
          </p>
          <p class="text-xs text-blueberry-500">{{ displayVal(props.family.mother_occupation) }}</p>
        </div>
        <div>
          <span class="text-xs text-blueberry-400 block">Spouse</span>
          <p class="font-medium">
            {{ displayVal(props.family.spouse_name || (props.family as any).spouse_full_name) }}
          </p>
          <p class="text-xs text-blueberry-500">{{ displayVal(props.family.spouse_occupation) }}</p>
        </div>
        <div class="sm:col-span-3 pt-2 border-t border-appleCore-100">
          <span class="text-xs text-red-600 block font-semibold uppercase tracking-wider">
            Emergency Contact
          </span>
          <p class="font-bold text-blueberry-900">
            {{ displayVal(props.family.emergency_contact_name) }}
            <span class="font-normal text-xs text-blueberry-500 ml-1">
              ({{
                displayVal(
                  props.family.emergency_contact_relationship ||
                    (props.family as any).emergency_contact_relation
                )
              }})
            </span>
          </p>
          <p class="text-xs text-red-700 font-medium mt-0.5">
            <i class="pi pi-phone mr-1" />{{ displayVal(props.family.emergency_contact_phone) }}
          </p>
        </div>
      </div>
      <p v-else class="text-blueberry-400 text-sm italic">Not filled yet</p>
    </div>

    <!-- 6️⃣ Lifestyle Summary -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-5 space-y-3">
      <div class="flex justify-between items-center border-b border-appleCore-100 pb-2">
        <h4 class="font-serif font-bold text-blueberry-900">Lifestyle & Health</h4>
        <button
          type="button"
          class="text-xs text-apricot-600 font-semibold hover:underline cursor-pointer"
          @click="emit('go-to', 5)"
        >
          Edit
        </button>
      </div>
      <div v-if="props.lifestyle" class="flex flex-wrap gap-2 text-sm">
        <span
          v-if="props.lifestyle.is_smoking"
          class="px-3 py-1 bg-orange-50 text-orange-800 rounded-full border border-orange-200 text-xs"
        >
          🚬 Smoking
        </span>
        <span
          v-if="props.lifestyle.is_drinking_alcohol"
          class="px-3 py-1 bg-blue-50 text-blue-800 rounded-full border border-blue-200 text-xs"
        >
          🍺 Drinking
        </span>
        <span
          v-if="props.lifestyle.has_medical_condition"
          class="px-3 py-1 bg-red-50 text-red-800 rounded-full border border-red-200 text-xs font-semibold"
        >
          🏥 Medical Condition
        </span>
        <span
          v-if="props.lifestyle.has_allergies"
          class="px-3 py-1 bg-yellow-50 text-yellow-800 rounded-full border border-yellow-200 text-xs font-semibold"
        >
          ⚠️ Allergies
        </span>
        <span
          v-if="
            !props.lifestyle.is_smoking &&
            !props.lifestyle.is_drinking_alcohol &&
            !props.lifestyle.has_medical_condition &&
            !props.lifestyle.has_allergies
          "
          class="text-blueberry-400 italic text-xs"
        >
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
        <button
          type="button"
          class="text-xs text-apricot-600 font-semibold hover:underline cursor-pointer"
          @click="emit('go-to', 6)"
        >
          Edit
        </button>
      </div>
      <div v-if="props.educations.length > 0" class="space-y-2">
        <div
          v-for="(edu, idx) in props.educations"
          :key="idx"
          class="p-3 rounded-xl bg-appleCore-50/60 border border-appleCore-100 text-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2"
        >
          <div>
            <p class="font-semibold text-blueberry-900">
              {{ formatEduLevel(edu.education_level) }} — {{ displayVal(edu.school_name) }}
            </p>
            <p v-if="edu.course || edu.degree_or_field" class="text-xs text-blueberry-500">
              {{ edu.course || edu.degree_or_field }}
            </p>
            <p class="text-xs text-blueberry-400 font-mono mt-0.5">
              {{ edu.year_started || edu.start_date || '—' }} –
              {{ edu.year_ended || edu.end_date || 'Present' }}
            </p>
          </div>
          <span
            class="px-2.5 py-0.5 text-xs font-semibold rounded-md uppercase tracking-wide"
            :class="getEduRemarkBadgeClass(getEduRemark(edu))"
          >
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
        <button
          type="button"
          class="text-xs text-apricot-600 font-semibold hover:underline cursor-pointer"
          @click="emit('go-to', 7)"
        >
          Edit
        </button>
      </div>
      <div v-if="props.employments.length > 0" class="space-y-2">
        <div
          v-for="(emp, idx) in props.employments"
          :key="idx"
          class="p-3 rounded-xl bg-appleCore-50/60 border border-appleCore-100 text-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2"
        >
          <div>
            <p class="font-semibold text-blueberry-900">{{ displayVal(emp.company_name) }}</p>
            <p class="text-xs text-blueberry-600">
              {{ displayVal(emp.position) }} <span v-if="emp.country">({{ emp.country }})</span>
            </p>
            <p class="text-xs text-blueberry-400 font-mono mt-0.5">{{ formatWorkPeriod(emp) }}</p>
          </div>
          <span
            v-if="emp.salary || emp.monthly_salary"
            class="text-xs font-medium text-blueberry-700 bg-white px-2.5 py-1 rounded-md border border-appleCore-200"
          >
            {{ displayCurrency(emp.salary || emp.monthly_salary, emp.salary_currency ?? 'PHP') }}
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
        <button
          type="button"
          class="text-xs text-apricot-600 font-semibold hover:underline cursor-pointer"
          @click="emit('go-to', 8)"
        >
          Edit
        </button>
      </div>
      <div v-if="props.tattoos.length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
        <div
          v-for="(tat, idx) in props.tattoos"
          :key="idx"
          class="p-2.5 rounded-lg bg-appleCore-50 border border-appleCore-100"
        >
          <span class="font-semibold text-blueberry-800">
            {{ displayVal(tat.location || (tat as any).tattoo_location) }}
          </span>
          <span class="text-xs ml-2 text-blueberry-500">
            ({{ tat.is_visible || (tat as any).is_visible_unclothed ? 'Visible' : 'Hidden' }})
          </span>
          <p
            v-if="tat.description || (tat as any).tattoo_description"
            class="text-xs text-blueberry-600 italic mt-0.5"
          >
            "{{ tat.description || (tat as any).tattoo_description }}"
          </p>
        </div>
      </div>
      <p v-else class="text-blueberry-400 text-sm italic">No tattoos reported</p>
    </div>

    <!-- Actions -->
    <div class="flex items-center justify-between pt-4 border-t border-appleCore-100">
      <Button label="Back" icon="pi pi-arrow-left" severity="secondary" outlined @click="emit('back')" />
      <Button
        :label="props.hasErrors ? 'Fix Errors First' : 'Submit Application'"
        :icon="props.hasErrors ? 'pi pi-lock' : 'pi pi-check'"
        icon-pos="right"
        :loading="props.loading"
        :disabled="props.loading || props.hasErrors"
        :class="
          props.hasErrors
            ? '!bg-red-50 !border-red-200 !text-red-600 !px-8 !py-3 !rounded-xl font-bold cursor-not-allowed'
            : '!bg-apricot-500 hover:!bg-apricot-600 !border-apricot-500 !text-white !px-8 !py-3 !rounded-xl font-bold cursor-pointer'
        "
        @click="emit('submit')"
      />
    </div>
  </div>
</template>