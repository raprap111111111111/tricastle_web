<!-- src/public-apply/pages/PublicApplyForm.vue -->
<script setup lang="ts">
import { ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'

import { useApplicantWizard } from '@/features/applicants/composables/useApplicantWizard'
import publicApplyApi from '@/public-apply/services/publicApplyApi'

// ─── Import Tabs & Components ─────────────────────────────────────────────────
import WizardStepper from '@/features/applicants/components/WizardStepper.vue'
import PersonalTab, { type PublicPersonalFormValues } from '@/public-apply/components/tabs/PersonalTab.vue'
import PhysicalAddressTab from '@/public-apply/components/tabs/PhysicalAddressTab.vue'
import DocumentsTab from '@/public-apply/components/tabs/DocumentsTab.vue'
import DeploymentTab from '@/public-apply/components/tabs/DeploymentTab.vue'
import FamilyTab from '@/public-apply/components/tabs/FamilyTab.vue'
import LifestyleTab from '@/public-apply/components/tabs/LifestyleTab.vue'
import EducationTab from '@/public-apply/components/tabs/EducationTab.vue'
import EmploymentTab from '@/public-apply/components/tabs/EmploymentTab.vue'
import TattooTab from '@/public-apply/components/tabs/TattooTab.vue'
import ReviewTab from '@/public-apply/components/tabs/ReviewTab.vue'
import DuplicateWarningDialog from '@/features/applicants/components/DuplicateWarningDialog.vue'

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
import type { DuplicateItem } from '@/features/applicants/types'

interface WizardStepItem {
  key: string
  label: string
  description?: string
}

const toast = useToast()

const {
  steps,
  currentStepIndex,
  currentStep,
  progress,
  stepStates,
  hasErrors,
  invalidSteps,
  firstInvalidStepIndex,
  setStepState,
  goNext,
  goBack,
  goToStep,
} = useApplicantWizard()

// ─── Submission State ─────────────────────────────────────────────────────────
const isSubmitting = ref(false)
const isSubmitted = ref(false)
const submittedApplicant = ref<{ applicant_code: string; full_name: string } | null>(null)

// ─── Wizard State ──────────────────────────────────────────────────────────────
const personalData = ref<PublicPersonalFormValues | null>(null)
const physicalData = ref<PhysicalAddressFormValues | null>(null)
const documentsData = ref<DocumentsFormValues | null>(null)
const deploymentData = ref<DeploymentFormValues | null>(null)
const familyData = ref<FamilyFormValues | null>(null)
const lifestyleData = ref<LifestyleFormValues | null>(null)
const educationsData = ref<EducationEntryValues[]>([])
const employmentsData = ref<EmploymentEntryValues[]>([])
const tattoosData = ref<TattooEntryValues[]>([])

// ─── Duplicate Dialog ─────────────────────────────────────────────────────────
const duplicateDialog = ref(false)
const foundDuplicates = ref<DuplicateItem[]>([])

// ─── Validate Handlers ────────────────────────────────────────────────────────
function onPersonalValidate(values: PublicPersonalFormValues | null) {
  personalData.value = values
  setStepState('personal', values ? 'valid' : 'invalid')
}

function onPhysicalValidate(values: PhysicalAddressFormValues | null) {
  physicalData.value = values
  setStepState('physical', values ? 'valid' : 'invalid')
}

function onDocumentsValidate(values: DocumentsFormValues | null) {
  documentsData.value = values
  const hasPhoto = values?.id_photo instanceof File || (values as any)?.id_photo_file instanceof File
  setStepState('documents', hasPhoto ? 'valid' : 'invalid')
}

function onDeploymentValidate(values: DeploymentFormValues | null) {
  deploymentData.value = values
  setStepState('deployment', 'valid')
}

function onFamilyValidate(values: FamilyFormValues | null) {
  familyData.value = values
  setStepState('family', 'valid')
}

function onLifestyleValidate(values: LifestyleFormValues | null) {
  lifestyleData.value = values
  setStepState('lifestyle', values ? 'valid' : 'invalid')
}

// ─── Next Handlers ────────────────────────────────────────────────────────────
function onPersonalNext(values: PublicPersonalFormValues) {
  personalData.value = values
  setStepState('personal', 'valid')
  goNext()
}

function onPhysicalNext(values: PhysicalAddressFormValues) {
  physicalData.value = values
  setStepState('physical', 'valid')
  goNext()
}

function onDocumentsNext(values: DocumentsFormValues) {
  documentsData.value = values
  setStepState('documents', 'valid')
  goNext()
}

function onDeploymentNext(values: DeploymentFormValues) {
  deploymentData.value = values
  setStepState('deployment', 'valid')
  goNext()
}

function onFamilyNext(values: FamilyFormValues) {
  familyData.value = values
  setStepState('family', 'valid')
  goNext()
}

function onLifestyleNext(values: LifestyleFormValues) {
  lifestyleData.value = values
  setStepState('lifestyle', 'valid')
  goNext()
}

function onEducationNext(values: { educations: EducationEntryValues[] } | EducationEntryValues[]) {
  educationsData.value = Array.isArray(values) ? values : (values?.educations ?? [])
  setStepState('education', 'valid')
  goNext()
}

function onEmploymentNext(values: { employments: EmploymentEntryValues[] } | EmploymentEntryValues[]) {
  employmentsData.value = Array.isArray(values) ? values : (values?.employments ?? [])
  setStepState('employment', 'valid')
  goNext()
}

function onTattooNext(values: { tattoos: TattooEntryValues[] } | TattooEntryValues[]) {
  tattoosData.value = Array.isArray(values) ? values : (values?.tattoos ?? [])
  setStepState('tattoos', 'valid')
  goNext()
}

// ─── Duplicate Pre-check via Public API ──────────────────────────────────────
const bypassDuplicateWarning = ref(false)

async function preCheckDuplicates(): Promise<boolean> {
  if (!personalData.value || bypassDuplicateWarning.value) return true

  try {
    const rawPersonal = personalData.value as any
    const res = await publicApplyApi.post('/check-duplicates', {
      email: rawPersonal.email,
      first_name: rawPersonal.first_name,
      middle_name: rawPersonal.middle_name || undefined,
      last_name: rawPersonal.last_name,
      date_of_birth: rawPersonal.birth_date || rawPersonal.date_of_birth || undefined,
      passport_number: documentsData.value?.passport_number || undefined,
    })

    const data = res.data?.data ?? res.data ?? {}
    const duplicates: DuplicateItem[] = data.duplicates ?? []

    // 1. Hard blockers (email / passport) — stops submission completely
    if (data.has_blockers || duplicates.some((d: any) => d.severity === 'block' || d.severity === 'blocker')) {
      foundDuplicates.value = duplicates
      duplicateDialog.value = true
      return false
    }

    // 2. Soft warnings (name / birthdate match) — shows dialog for applicant review
    if (data.has_warnings || data.has_duplicates || duplicates.length > 0) {
      foundDuplicates.value = duplicates
      duplicateDialog.value = true
      return false
    }
  } catch {
    // If pre-check fails network-wise, proceed and let backend validation guard
    return true
  }

  return true
}

async function onProceedAnyway() {
  // Extra safety: Never allow proceed if any blocker (email/passport) exists
  const hasBlocker = foundDuplicates.value.some(
    (d: any) => d.severity === 'block' || d.severity === 'blocker' || d.type === 'email' || d.type === 'passport'
  )

  if (hasBlocker) {
    toast.add({
      severity: 'error',
      summary: 'Cannot Proceed',
      detail: 'This email address or passport is already registered. Please check your information.',
      life: 5000,
    })
    return
  }

  duplicateDialog.value = false
  bypassDuplicateWarning.value = true

  try {
    await onFinalSubmit()
  } finally {
    bypassDuplicateWarning.value = false
  }
}

// ─── Helper: Build Multipart FormData ─────────────────────────────────────────
function buildMultipartFormData(): FormData {
  const formData = new FormData()

  // 1. Resolve & Append ID Photo strictly as binary File
  const rawDoc = (documentsData.value ?? {}) as any
  const photo =
    rawDoc.id_photo instanceof File
      ? rawDoc.id_photo
      : rawDoc.id_photo_file instanceof File
        ? rawDoc.id_photo_file
        : null

  if (photo) {
    formData.append('id_photo', photo, photo.name)
  }

  // 2. Resolve & Append Biodata
  if (rawDoc.biodata_file instanceof File) {
    formData.append('biodata_file', rawDoc.biodata_file, rawDoc.biodata_file.name)
  }

  // 3. Extract Japan Contacts if nested in deployment
  const rawDeployment = (deploymentData.value ?? {}) as any
  const japanContacts = rawDeployment.japan_contacts ?? []
  const { japan_contacts: _discardContacts, ...deploymentFields } = rawDeployment

  // 4. Strip nested address structures from physical
  const rawPhysical = (physicalData.value ?? {}) as any
  const {
    currentAddress: _ca,
    permanentAddress: _pa,
    sameAsCurrent: _sac,
    ...physicalFields
  } = rawPhysical

  // 5. Prepare Payload Dictionary
  const payloadDict: Record<string, any> = {
    ...(personalData.value ?? {}),
    ...physicalFields,
    passport_number: rawDoc.passport_number || null,
    passport_issue_date: rawDoc.passport_issue_date || null,
    passport_expiry: rawDoc.passport_expiry || null,
    sss_number: rawDoc.sss_number || null,
    tin_number: rawDoc.tin_number || null,
    philhealth_number: rawDoc.philhealth_number || null,
    pagibig_number: rawDoc.pagibig_number || null,
    ...deploymentFields,
    japan_contacts: japanContacts,
    ...(familyData.value ?? {}),
    lifestyle: lifestyleData.value ?? null,
    educations: educationsData.value ?? [],
    employments: employmentsData.value ?? [],
    tattoos: tattoosData.value ?? [],
    status: 'self_registered',
    registration_source: 'qr_code',
  }

  for (const [key, val] of Object.entries(payloadDict)) {
    if (val === undefined || val === null || val === '') continue
    // Skip file keys so they are not overwritten by string coercion
    if (['id_photo', 'id_photo_file', 'biodata_file'].includes(key)) continue

    if (Array.isArray(val) || (typeof val === 'object' && !(val instanceof Date) && !(val instanceof File))) {
      formData.append(key, JSON.stringify(val))
    } else if (typeof val === 'boolean') {
      formData.append(key, val ? '1' : '0')
    } else {
      formData.append(key, String(val))
    }
  }

  return formData
}

// ─── Final Submit via Public Endpoint ─────────────────────────────────────────
async function onFinalSubmit() {
  if (hasErrors.value) {
    const stepLabels = invalidSteps.value.map((s: WizardStepItem) => s.label).join(', ')
    toast.add({
      severity: 'error',
      summary: 'Validation Errors',
      detail: `Please fix errors in: ${stepLabels}`,
      life: 5000,
    })
    if (firstInvalidStepIndex.value !== null) {
      goToStep(firstInvalidStepIndex.value)
    }
    return
  }

  if (!personalData.value) {
    toast.add({
      severity: 'warn',
      summary: 'Incomplete',
      detail: 'Please fill in your personal information.',
      life: 3000,
    })
    goToStep(0)
    return
  }

  const rawDoc = (documentsData.value ?? {}) as any
  const hasPhoto = rawDoc.id_photo instanceof File || rawDoc.id_photo_file instanceof File

  if (!hasPhoto) {
    toast.add({
      severity: 'error',
      summary: 'Missing Photo',
      detail: 'Please upload your 2x2 ID Photo in Step 3 (Documents).',
      life: 5000,
    })
    const docStepIdx = steps.findIndex((s: WizardStepItem) => s.key === 'documents')
    if (docStepIdx !== -1) goToStep(docStepIdx)
    return
  }

  const canProceed = await preCheckDuplicates()
  if (!canProceed) return

  isSubmitting.value = true

  try {
    const formData = buildMultipartFormData()
    const res = await publicApplyApi.post('/apply', formData, {
      headers: {
        'Content-Type': undefined, // Let browser set boundary automatically
      },
    })
    const result = res.data?.data ?? res.data?.applicant ?? res.data

    submittedApplicant.value = {
      applicant_code: result?.applicant_code ?? 'Pending Registration',
      full_name: `${personalData.value.first_name} ${personalData.value.last_name}`,
    }

    isSubmitted.value = true
  } catch (e: any) {
    if (e?.response?.status === 409 && e?.response?.data?.duplicates?.length) {
      foundDuplicates.value = e.response.data.duplicates
      duplicateDialog.value = true
      return
    }

    if (e?.response?.status === 422) {
      const errors = e.response.data.errors ?? {}
      const firstError = Object.values(errors)[0] as string[] | undefined

      toast.add({
        severity: 'error',
        summary: 'Validation Failed',
        detail: firstError?.[0] ?? e.response.data.message ?? 'Please check your inputs.',
        life: 5000,
      })

      if (errors.id_photo) {
        goToStep(steps.findIndex((s: WizardStepItem) => s.key === 'documents'))
      } else if (errors.email || errors.first_name || errors.last_name || errors.password) {
        goToStep(steps.findIndex((s: WizardStepItem) => s.key === 'personal'))
      } else if (
        errors.skill_category ||
        errors.trade_or_occupation ||
        errors.jlpt_level ||
        errors.willing_to_be_deployed
      ) {
        goToStep(steps.findIndex((s: WizardStepItem) => s.key === 'deployment'))
      } else if (
        errors.father_name ||
        errors.mother_name ||
        errors.spouse_name ||
        errors.emergency_contact_phone
      ) {
        goToStep(steps.findIndex((s: WizardStepItem) => s.key === 'family'))
      }
      return
    }

    toast.add({
      severity: 'error',
      summary: 'Submission Error',
      detail: e?.response?.data?.message ?? 'Could not submit registration. Please try again.',
      life: 4000,
    })
  } finally {
    isSubmitting.value = false
  }
}

function onDuplicateDialogClose() {
  duplicateDialog.value = false
  const hasBlocker = foundDuplicates.value.some(
    (d: any) => d.severity === 'block' || d.severity === 'blocker' || d.type === 'email' || d.type === 'passport'
  )
  if (hasBlocker) {
    goToStep(steps.findIndex((s: WizardStepItem) => s.key === 'personal'))
  }
}

function resetForm() {
  window.location.reload()
}
</script>

<template>
  <div class="flex flex-col gap-6 p-6 lg:p-8 max-w-5xl mx-auto min-h-screen">
    <!-- ─── Success Confirmation ───────────────────────────── -->
    <div v-if="isSubmitted"
      class="bg-white rounded-3xl border border-appleCore-200 p-8 sm:p-12 shadow-sm text-center max-w-xl mx-auto my-auto flex flex-col items-center gap-6">
      <div
        class="w-20 h-20 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 text-4xl shadow-sm">
        <i class="pi pi-check" />
      </div>

      <div class="space-y-2">
        <h2 class="text-2xl sm:text-3xl font-serif font-bold text-blueberry-900">
          Application Submitted!
        </h2>
        <p class="text-sm text-blueberry-600">
          Thank you, <strong class="text-blueberry-900">{{ submittedApplicant?.full_name }}</strong>. Your registration
          details have been received.
        </p>
      </div>

      <div
        class="w-full bg-purple-50/70 border border-purple-200/80 rounded-2xl p-5 flex flex-col items-center gap-1.5">
        <span class="text-xs uppercase font-bold tracking-wider text-purple-700">Your Applicant Reference Code</span>
        <span class="font-mono text-2xl font-black text-purple-900 tracking-wider">
          {{ submittedApplicant?.applicant_code }}
        </span>
        <span class="text-[11px] text-purple-600">Please take a screenshot or note this code for your reference.</span>
      </div>

      <div
        class="text-left bg-appleCore-50/70 border border-appleCore-100 rounded-xl p-4 text-xs text-blueberry-600 space-y-2 w-full">
        <div class="flex items-start gap-2">
          <i class="pi pi-info-circle text-purple-600 mt-0.5 shrink-0" />
          <span>Your application is currently <strong>Pending Review</strong> by our staff.</span>
        </div>
        <div class="flex items-start gap-2">
          <i class="pi pi-bell text-purple-600 mt-0.5 shrink-0" />
          <span>Once approved, you will receive confirmation and your Applicant Portal credentials will be
            activated.</span>
        </div>
      </div>

      <div class="flex items-center gap-3 w-full">
        <Button label="Submit Another Application" icon="pi pi-plus" outlined
          class="w-full !text-blueberry-700 !border-blueberry-200 hover:!bg-blueberry-50 !rounded-xl !py-2.5 !text-xs font-bold"
          @click="resetForm" />
      </div>
    </div>

    <!-- ─── Application Wizard Form ────────────────────────── -->
    <template v-else>
      <div class="flex items-center justify-between border-b border-appleCore-100 pb-4">
        <div>
          <h1 class="text-2xl font-serif font-bold text-blueberry-900 tracking-tight flex items-center gap-2">
            <i class="pi pi-qrcode text-purple-600" />
            Applicant Registration
          </h1>
          <p class="text-xs sm:text-sm text-blueberry-500">{{ currentStep.description }}</p>
        </div>
      </div>

      <div
        class="flex items-center gap-2.5 px-4 py-3 bg-purple-50/80 border border-purple-200/80 rounded-xl text-xs text-purple-900 shadow-2xs">
        <i class="pi pi-info-circle text-purple-600 text-base shrink-0" />
        <span>
          Please fill out all required information accurately. Once submitted, your registration will be reviewed by
          Tricastle staff.
        </span>
      </div>

      <WizardStepper :steps="steps" :current-index="currentStepIndex" :progress="progress" :step-states="stepStates"
        @go-to="goToStep" />

      <div v-if="hasErrors" class="flex items-start gap-3 p-4 bg-red-50/90 border border-red-200 rounded-xl shadow-2xs">
        <i class="pi pi-exclamation-triangle text-red-600 text-lg mt-0.5 shrink-0" />
        <div class="flex-1">
          <h4 class="text-xs font-bold text-red-900">
            {{ invalidSteps.length }} step{{ invalidSteps.length > 1 ? 's have' : ' has' }} validation errors
          </h4>
          <div class="flex flex-wrap gap-2 mt-2">
            <button v-for="step in invalidSteps" :key="step.key" type="button"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white text-red-700 rounded-lg text-xs font-semibold border border-red-200 hover:bg-red-100 transition-colors shadow-2xs"
              @click="goToStep(steps.findIndex((s: WizardStepItem) => s.key === step.key))">
              <i class="pi pi-arrow-right text-[10px]" />
              {{ step.label }}
            </button>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-appleCore-200 p-6 shadow-2xs">
        <PersonalTab v-if="currentStep.key === 'personal'" :initial-values="personalData ?? undefined"
          @next="onPersonalNext" @validate="onPersonalValidate" />

        <PhysicalAddressTab v-else-if="currentStep.key === 'physical'" :initial-values="physicalData ?? undefined"
          @next="onPhysicalNext" @validate="onPhysicalValidate" @back="goBack" />

        <DocumentsTab v-else-if="currentStep.key === 'documents'" :initial-values="documentsData ?? undefined"
          @next="onDocumentsNext" @validate="onDocumentsValidate" @back="goBack" />

        <DeploymentTab v-else-if="currentStep.key === 'deployment'" :initial-values="deploymentData ?? undefined"
          @next="onDeploymentNext" @validate="onDeploymentValidate" @back="goBack" />

        <FamilyTab v-else-if="currentStep.key === 'family'" :initial-values="familyData ?? undefined"
          :civil-status="personalData?.civil_status ?? null" @next="onFamilyNext" @validate="onFamilyValidate"
          @back="goBack" />

        <LifestyleTab v-else-if="currentStep.key === 'lifestyle'" :initial-values="lifestyleData ?? undefined"
          @next="onLifestyleNext" @validate="onLifestyleValidate" @back="goBack" />

        <EducationTab v-else-if="currentStep.key === 'education'" :initial-values="educationsData"
          @next="onEducationNext" @back="goBack" />

        <EmploymentTab v-else-if="currentStep.key === 'employment'" :initial-values="employmentsData"
          @next="onEmploymentNext" @back="goBack" />

        <TattooTab v-else-if="currentStep.key === 'tattoos'" :initial-values="tattoosData" @next="onTattooNext"
          @back="goBack" />

        <ReviewTab v-else-if="currentStep.key === 'review'" :personal="(personalData as any)"
          :physical="(physicalData as any)" :documents="(documentsData as any)" :deployment="(deploymentData as any)"
          :family="(familyData as any)" :lifestyle="(lifestyleData as any)" :educations="educationsData"
          :employments="employmentsData" :tattoos="tattoosData" :loading="isSubmitting" :has-errors="hasErrors"
          :invalid-steps="invalidSteps" @submit="onFinalSubmit" @back="goBack" @go-to="goToStep" @edit="goToStep" />
      </div>

      <DuplicateWarningDialog v-model:visible="duplicateDialog" :duplicates="foundDuplicates"
        @close="onDuplicateDialogClose" @proceed="onProceedAnyway" />
    </template>
  </div>
</template>