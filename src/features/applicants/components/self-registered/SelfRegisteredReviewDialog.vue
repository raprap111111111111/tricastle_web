<!-- src/features/applicants/components/self-registered/SelfRegisteredReviewDialog.vue -->
<script setup lang="ts">
import { ref, watch } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import Textarea from 'primevue/textarea'
import type { Applicant } from '../../types'

const props = defineProps<{
  visible: boolean
  applicant: Applicant | null
  isProcessing: boolean
  startWithRejectPrompt?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void
  (e: 'approve', applicant: Applicant): void
  (e: 'reject', payload: { applicant: Applicant; reason: string }): void
}>()

const activeTab = ref<'all' | 'personal' | 'documents_deployment' | 'family_lifestyle' | 'education_work' | 'tattoos_japan'>('all')
const showRejectPrompt = ref(false)
const rejectionReason = ref('')

watch(
  () => props.visible,
  (open) => {
    if (open) {
      activeTab.value = 'all'
      showRejectPrompt.value = Boolean(props.startWithRejectPrompt)
      rejectionReason.value = ''
    }
  },
)

function close() {
  emit('update:visible', false)
}

function handleConfirmReject() {
  if (!props.applicant || !rejectionReason.value.trim()) return
  emit('reject', {
    applicant: props.applicant,
    reason: rejectionReason.value.trim(),
  })
}

// ─── Helpers ──────────────────────────────────────────
function displayVal(val: any, fallback = '—'): string {
  if (val === null || val === undefined || val === '') return fallback
  return String(val)
}

function displayBool(val: any): string {
  if (val === true || val === 'true' || val === 1 || val === '1') return 'Yes'
  if (val === false || val === 'false' || val === 0 || val === '0') return 'No'
  return '—'
}

function getInitials(first = '', last = ''): string {
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase() || 'AP'
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
</script>

<template>
  <Dialog
    :visible="props.visible"
    modal
    :draggable="false"
    :style="{ width: '920px' }"
    :closable="!props.isProcessing"
    :pt="{
      root: { class: 'rounded-2xl overflow-hidden' },
      header: { class: '!p-0' },
      content: { class: '!p-0' },
    }"
    @update:visible="emit('update:visible', $event)"
  >
    <template #container>
      <div v-if="props.applicant" class="bg-slate-50/50 rounded-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <!-- Dialog Header -->
        <div class="flex items-center justify-between p-5 border-b border-appleCore-100 bg-white">
          <div class="flex items-center gap-3.5">
            <div class="w-12 h-12 rounded-xl bg-apricot-100 text-apricot-800 font-bold text-base flex items-center justify-center border border-apricot-200 shadow-xs">
              {{ getInitials(props.applicant.first_name, props.applicant.last_name) }}
            </div>
            <div>
              <div class="flex items-center gap-2.5">
                <h3 class="text-base font-bold text-blueberry-900">
                  {{ displayVal(props.applicant.first_name) }}
                  {{ props.applicant.middle_name ? props.applicant.middle_name + ' ' : '' }}
                  {{ displayVal(props.applicant.last_name) }}
                  {{ props.applicant.suffix || '' }}
                </h3>
                <span class="font-mono text-xs font-bold text-apricot-800 bg-apricot-50 px-2 py-0.5 rounded border border-apricot-200">
                  {{ props.applicant.applicant_code }}
                </span>
              </div>
              <p class="text-xs text-blueberry-500 mt-0.5">
                Registered: {{ formatDate(props.applicant.created_at || (props.applicant as any).registered_at) }} •
                Status: <strong class="text-amber-700">Self-Registered</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            class="w-8 h-8 rounded-full flex items-center justify-center hover:bg-appleCore-100 text-blueberry-500 transition-colors"
            @click="close"
          >
            <i class="pi pi-times text-xs" />
          </button>
        </div>

        <!-- Tabs -->
        <div class="flex border-b border-appleCore-100 bg-white px-5 overflow-x-auto">
          <button
            v-for="tab in [
              { key: 'all', label: 'All Details', icon: 'pi-list' },
              { key: 'personal', label: 'Personal & Address', icon: 'pi-user' },
              { key: 'documents_deployment', label: 'Docs & Deployment', icon: 'pi-id-card' },
              { key: 'family_lifestyle', label: 'Family & Lifestyle', icon: 'pi-users' },
              { key: 'education_work', label: 'Education & Work', icon: 'pi-briefcase' },
              { key: 'tattoos_japan', label: 'Tattoos & Japan Contacts', icon: 'pi-globe' },
            ]"
            :key="tab.key"
            type="button"
            class="flex items-center gap-2 py-3 px-3.5 border-b-2 text-xs font-bold whitespace-nowrap transition-all"
            :class="activeTab === tab.key ? 'border-apricot-500 text-apricot-700 bg-apricot-50/30' : 'border-transparent text-blueberry-500 hover:text-blueberry-800'"
            @click="activeTab = tab.key as any"
          >
            <i :class="`pi ${tab.icon} text-xs`" />
            {{ tab.label }}
          </button>
        </div>

        <!-- Body -->
        <div class="flex-1 overflow-y-auto p-5 space-y-5">
          <!-- 1️⃣ Personal Information -->
          <section
            v-if="activeTab === 'all' || activeTab === 'personal'"
            class="bg-white rounded-xl border border-appleCore-100 p-5 shadow-xs"
          >
            <h4 class="text-sm font-serif font-semibold text-blueberry-800 flex items-center gap-2 mb-3 border-b border-appleCore-100 pb-2.5">
              <i class="pi pi-user text-apricot-500" /> Personal Information
            </h4>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Name</span>
                <p class="font-medium text-blueberry-900">
                  {{ displayVal(props.applicant.first_name) }}
                  {{ props.applicant.middle_name ? props.applicant.middle_name + ' ' : '' }}
                  {{ displayVal(props.applicant.last_name) }}
                  {{ props.applicant.suffix || '' }}
                </p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Email</span>
                <p class="font-medium text-blueberry-900 truncate">{{ displayVal(props.applicant.email) }}</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Phone</span>
                <p class="font-medium text-blueberry-900 font-mono">{{ displayVal(props.applicant.mobile || props.applicant.phone) }}</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Gender</span>
                <p class="font-medium text-blueberry-900 capitalize">{{ displayVal(props.applicant.gender) }}</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Civil Status</span>
                <p class="font-medium text-blueberry-900 capitalize">{{ displayVal(props.applicant.civil_status) }}</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Date of Birth & Age</span>
                <p class="font-medium text-blueberry-900">
                  {{ formatDate(props.applicant.date_of_birth) }}
                  <span v-if="props.applicant.age">({{ props.applicant.age }} yrs)</span>
                </p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Children</span>
                <p class="font-medium text-blueberry-900">{{ props.applicant.number_of_children ?? 0 }} Child(ren)</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Nationality & Religion</span>
                <p class="font-medium text-blueberry-900">
                  {{ displayVal(props.applicant.nationality, 'Filipino') }} · {{ displayVal(props.applicant.religion) }}
                </p>
              </div>
            </div>
          </section>

          <!-- 2️⃣ Physical & Address -->
          <section
            v-if="activeTab === 'all' || activeTab === 'personal'"
            class="bg-white rounded-xl border border-appleCore-100 p-5 shadow-xs"
          >
            <h4 class="text-sm font-serif font-semibold text-blueberry-800 flex items-center gap-2 mb-3 border-b border-appleCore-100 pb-2.5">
              <i class="pi pi-heart text-apricot-500" /> Physical & Address
            </h4>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Height</span>
                <p class="font-medium text-blueberry-900">{{ props.applicant.height_cm ? `${props.applicant.height_cm} cm` : '—' }}</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Weight</span>
                <p class="font-medium text-blueberry-900">{{ props.applicant.weight_kg ? `${props.applicant.weight_kg} kg` : '—' }}</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Blood Type</span>
                <p class="font-medium text-blueberry-900">{{ displayVal(props.applicant.blood_type) }}</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Dominant Hand</span>
                <p class="font-medium text-blueberry-900 capitalize">{{ displayVal(props.applicant.dominant_hand) }}</p>
              </div>
              <div class="md:col-span-2">
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Current Address</span>
                <p class="font-medium text-blueberry-900">{{ displayVal(props.applicant.current_address) }}</p>
              </div>
              <div class="md:col-span-2">
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">City / Province</span>
                <p class="font-medium text-blueberry-900">
                  {{ [props.applicant.city, props.applicant.province].filter(Boolean).join(', ') || '—' }}
                </p>
              </div>
            </div>
          </section>

          <!-- 3️⃣ Documents & Deployment -->
          <section
            v-if="activeTab === 'all' || activeTab === 'documents_deployment'"
            class="bg-white rounded-xl border border-appleCore-100 p-5 shadow-xs"
          >
            <h4 class="text-sm font-serif font-semibold text-blueberry-800 flex items-center gap-2 mb-3 border-b border-appleCore-100 pb-2.5">
              <i class="pi pi-id-card text-apricot-500" /> Documents & Deployment
            </h4>
            
            <!-- Passport Details -->
            <div class="p-3 bg-appleCore-50/50 rounded-xl mb-4 border border-appleCore-100">
              <span class="text-[10px] uppercase font-bold tracking-wider text-blueberry-600 block mb-2">Passport Information</span>
              <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <div>
                  <span class="text-blueberry-400 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Passport Number</span>
                  <p class="font-medium text-blueberry-900 font-mono">{{ displayVal(props.applicant.passport_number) }}</p>
                </div>
                <div>
                  <span class="text-blueberry-400 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Date Issued</span>
                  <p class="font-medium text-blueberry-900">
                    {{ formatDate(props.applicant.passport_issue_date ?? (props.applicant as any).passport_issued_at) }}
                  </p>
                </div>
                <div>
                  <span class="text-blueberry-400 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Passport Expiry</span>
                  <p class="font-medium text-blueberry-900">{{ formatDate(props.applicant.passport_expiry) }}</p>
                </div>
                <div>
                  <span class="text-blueberry-400 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Issuing Office</span>
                  <p class="font-medium text-blueberry-900">{{ displayVal(props.applicant.passport_office?.name) }}</p>
                </div>
              </div>
            </div>

            <!-- Government IDs -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs mb-4">
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">SSS</span>
                <p class="font-medium text-blueberry-900 font-mono">{{ displayVal(props.applicant.sss_number) }}</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">TIN</span>
                <p class="font-medium text-blueberry-900 font-mono">{{ displayVal(props.applicant.tin_number) }}</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">PhilHealth</span>
                <p class="font-medium text-blueberry-900 font-mono">{{ displayVal(props.applicant.philhealth_number) }}</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Pag-IBIG</span>
                <p class="font-medium text-blueberry-900 font-mono">{{ displayVal(props.applicant.pagibig_number) }}</p>
              </div>
            </div>

            <!-- Deployment Preferences -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Skill Category</span>
                <p class="font-medium text-blueberry-900 capitalize">{{ displayVal(props.applicant.skill_category) }}</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Trade / Occupation</span>
                <p class="font-medium text-blueberry-900">{{ displayVal(props.applicant.trade_or_occupation || props.applicant.applied_position) }}</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">JLPT Level</span>
                <p class="font-medium text-blueberry-900">{{ displayVal(props.applicant.language?.jlpt_level) }}</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Willing to Deploy</span>
                <p class="font-medium text-blueberry-900">{{ displayBool(props.applicant.deployment?.willing_to_be_deployed) }}</p>
              </div>
            </div>
          </section>

          <!-- 4️⃣ Family & Lifestyle -->
          <section
            v-if="activeTab === 'all' || activeTab === 'family_lifestyle'"
            class="bg-white rounded-xl border border-appleCore-100 p-5 shadow-xs"
          >
            <h4 class="text-sm font-serif font-semibold text-blueberry-800 flex items-center gap-2 mb-3 border-b border-appleCore-100 pb-2.5">
              <i class="pi pi-users text-apricot-500" /> Family & Lifestyle
            </h4>

            <div v-if="props.applicant.family" class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs mb-4">
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Father</span>
                <p class="font-medium text-blueberry-900">{{ displayVal(props.applicant.family.father?.name) }}</p>
                <p class="text-blueberry-500">{{ displayVal(props.applicant.family.father?.occupation) }}</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Mother</span>
                <p class="font-medium text-blueberry-900">{{ displayVal(props.applicant.family.mother?.name) }}</p>
                <p class="text-blueberry-500">{{ displayVal(props.applicant.family.mother?.occupation) }}</p>
              </div>
              <div>
                <span class="text-blueberry-500 block text-[10px] uppercase font-bold tracking-wider mb-0.5">Spouse</span>
                <p class="font-medium text-blueberry-900">{{ displayVal(props.applicant.family.spouse?.name) }}</p>
                <p class="text-blueberry-500">{{ displayVal(props.applicant.family.spouse?.occupation) }}</p>
              </div>
            </div>

            <div v-if="props.applicant.lifestyle" class="flex flex-wrap gap-2 text-xs">
              <span v-if="props.applicant.lifestyle.is_smoking" class="px-2.5 py-1 bg-orange-50 text-orange-700 rounded-full border border-orange-200">
                🚬 Smoking
              </span>
              <span v-if="props.applicant.lifestyle.is_drinking_alcohol" class="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full border border-blue-200">
                🍺 Drinking
              </span>
              <span v-if="props.applicant.lifestyle.has_medical_condition" class="px-2.5 py-1 bg-red-50 text-red-700 rounded-full border border-red-200">
                🏥 Medical Condition
              </span>
              <span v-if="props.applicant.lifestyle.has_allergies" class="px-2.5 py-1 bg-yellow-50 text-yellow-700 rounded-full border border-yellow-200">
                ⚠️ Allergies
              </span>
            </div>
          </section>

          <!-- 5️⃣ Education & Work -->
          <section
            v-if="activeTab === 'all' || activeTab === 'education_work'"
            class="bg-white rounded-xl border border-appleCore-100 p-5 shadow-xs"
          >
            <h4 class="text-sm font-serif font-semibold text-blueberry-800 flex items-center gap-2 mb-3 border-b border-appleCore-100 pb-2.5">
              <i class="pi pi-briefcase text-apricot-500" /> Education & Work
            </h4>

            <div v-if="props.applicant.educations?.length" class="space-y-2 mb-4">
              <div
                v-for="edu in props.applicant.educations"
                :key="edu.id || edu.school_name"
                class="text-xs p-3 bg-appleCore-50/50 rounded-lg"
              >
                <p class="font-semibold text-blueberry-900">{{ edu.school_name }}</p>
                <p class="text-blueberry-500 capitalize">
                  {{ edu.education_level?.replace(/_/g, ' ') }}
                  <span v-if="edu.course"> · {{ edu.course }}</span>
                </p>
              </div>
            </div>

            <div v-if="props.applicant.employments?.length" class="space-y-2">
              <div
                v-for="emp in props.applicant.employments"
                :key="emp.id || emp.company_name"
                class="text-xs p-3 bg-appleCore-50/50 rounded-lg"
              >
                <p class="font-semibold text-blueberry-900">{{ emp.position }}</p>
                <p class="text-blueberry-500">{{ emp.company_name }}</p>
              </div>
            </div>
          </section>

          <!-- 6️⃣ Tattoos & Japan Contacts -->
          <section
            v-if="activeTab === 'all' || activeTab === 'tattoos_japan'"
            class="bg-white rounded-xl border border-appleCore-100 p-5 shadow-xs"
          >
            <h4 class="text-sm font-serif font-semibold text-blueberry-800 flex items-center gap-2 mb-3 border-b border-appleCore-100 pb-2.5">
              <i class="pi pi-globe text-apricot-500" /> Tattoos & Japan Contacts
            </h4>

            <!-- Tattoos -->
            <div v-if="props.applicant.tattoos?.length" class="mb-4">
              <p class="text-[10px] font-bold text-blueberry-500 uppercase tracking-wider mb-2">Tattoos</p>
              <div class="flex flex-wrap gap-2">
                <span
                  v-for="tat in props.applicant.tattoos"
                  :key="tat.id || tat.location"
                  class="px-2.5 py-1 bg-appleCore-50 border border-appleCore-200 rounded-full text-xs"
                >
                  {{ tat.location }}
                  <span v-if="tat.size" class="text-blueberry-400 capitalize">({{ tat.size }})</span>
                </span>
              </div>
            </div>

            <!-- Japan Contacts -->
            <div class="space-y-3">
              <div class="p-3 bg-indigo-50/60 rounded-xl text-xs">
                <span class="text-indigo-700 block text-[10px] font-bold uppercase tracking-wider mb-1.5">Marucon Contact</span>
                <div v-if="props.applicant.japan_contacts?.find((jc: any) => jc.affiliation_type === 'marucon')" class="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <div>
                    <span class="text-blueberry-400 block text-[10px]">Name</span>
                    <strong class="text-blueberry-900">{{ props.applicant.japan_contacts.find((jc: any) => jc.affiliation_type === 'marucon')?.name }}</strong>
                  </div>
                  <div>
                    <span class="text-blueberry-400 block text-[10px]">Batch</span>
                    <strong class="text-blueberry-900">{{ props.applicant.japan_contacts.find((jc: any) => jc.affiliation_type === 'marucon')?.batch_no || '—' }}</strong>
                  </div>
                  <div>
                    <span class="text-blueberry-400 block text-[10px]">Company</span>
                    <strong class="text-blueberry-900">{{ props.applicant.japan_contacts.find((jc: any) => jc.affiliation_type === 'marucon')?.company_name || '—' }}</strong>
                  </div>
                  <div>
                    <span class="text-blueberry-400 block text-[10px]">Relation</span>
                    <strong class="text-blueberry-900">{{ props.applicant.japan_contacts.find((jc: any) => jc.affiliation_type === 'marucon')?.relation || '—' }}</strong>
                  </div>
                </div>
                <p v-else class="text-blueberry-400 italic text-xs">No Marucon contacts declared.</p>
              </div>

              <div class="p-3 bg-appleCore-50/60 rounded-xl text-xs">
                <span class="text-blueberry-700 block text-[10px] font-bold uppercase tracking-wider mb-1.5">Non-Marucon Japan Contact</span>
                <div v-if="props.applicant.japan_contacts?.find((jc: any) => jc.affiliation_type === 'non_marucon')" class="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <div>
                    <span class="text-blueberry-400 block text-[10px]">Name</span>
                    <strong class="text-blueberry-900">{{ props.applicant.japan_contacts.find((jc: any) => jc.affiliation_type === 'non_marucon')?.name }}</strong>
                  </div>
                  <div>
                    <span class="text-blueberry-400 block text-[10px]">Contact</span>
                    <strong class="text-blueberry-900">{{ props.applicant.japan_contacts.find((jc: any) => jc.affiliation_type === 'non_marucon')?.contact_number || '—' }}</strong>
                  </div>
                  <div>
                    <span class="text-blueberry-400 block text-[10px]">Company</span>
                    <strong class="text-blueberry-900">{{ props.applicant.japan_contacts.find((jc: any) => jc.affiliation_type === 'non_marucon')?.company_name || '—' }}</strong>
                  </div>
                  <div>
                    <span class="text-blueberry-400 block text-[10px]">Relation</span>
                    <strong class="text-blueberry-900">{{ props.applicant.japan_contacts.find((jc: any) => jc.affiliation_type === 'non_marucon')?.relation || '—' }}</strong>
                  </div>
                </div>
                <p v-else class="text-blueberry-400 italic text-xs">No non-Marucon contacts declared.</p>
              </div>
            </div>
          </section>

          <!-- Rejection Prompt -->
          <div v-if="showRejectPrompt" class="p-4 bg-red-50 border border-red-200 rounded-xl space-y-2.5">
            <span class="text-xs font-bold text-red-900 block">Reason for Rejection</span>
            <Textarea
              v-model="rejectionReason"
              rows="2"
              placeholder="Specify why this applicant cannot be approved..."
              class="w-full !text-xs !p-2 !rounded-lg"
            />
            <div class="flex justify-end gap-2">
              <Button label="Cancel" text size="small" severity="secondary" @click="showRejectPrompt = false" />
              <Button
                label="Confirm Rejection"
                icon="pi pi-times"
                size="small"
                class="!bg-red-600 hover:!bg-red-700 !border-red-600 !text-white !font-bold !text-xs"
                :loading="props.isProcessing"
                @click="handleConfirmReject"
              />
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="flex items-center justify-between p-4 border-t border-appleCore-100 bg-white shrink-0">
          <Button
            v-if="!showRejectPrompt"
            label="Reject Application"
            icon="pi pi-times"
            severity="danger"
            text
            size="small"
            :disabled="props.isProcessing"
            @click="showRejectPrompt = true"
          />
          <div v-else />

          <div class="flex items-center gap-2">
            <Button
              label="Cancel"
              severity="secondary"
              text
              size="small"
              :disabled="props.isProcessing"
              @click="close"
            />
            <Button
              label="Approve & Activate Account"
              icon="pi pi-check"
              :loading="props.isProcessing"
              class="!bg-emerald-600 hover:!bg-emerald-700 !border-emerald-600 !text-white !font-bold !text-xs !px-5 !py-2.5 !rounded-xl shadow-md"
              @click="emit('approve', props.applicant)"
            />
          </div>
        </div>
      </div>
    </template>
  </Dialog>
</template>