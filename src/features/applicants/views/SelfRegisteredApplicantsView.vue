<!-- src/features/applicants/views/SelfRegisteredView.vue -->
<script setup lang="ts">
import { onMounted, onActivated, computed, watch, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { useConfirm } from 'primevue/useconfirm'

import Button from 'primevue/button'
import Select from 'primevue/select'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'

import { AppButton, AppStatCard } from '@shared/ui'
import { useApplicantStore } from '../stores/applicant.store'
import { usePubNub } from '@shared/pubnub/usePubNub'
import { PubNubChannels } from '@shared/pubnub/channels'
import type { Applicant } from '../types'

import SelfRegisteredTable from '../components/self-registered/SelfRegisteredTable.vue'
import SelfRegisteredReviewDialog from '../components/self-registered/SelfRegisteredReviewDialog.vue'

import {
  DEFAULT_COLUMN_KEYS,
  exportApplicantList,
} from '@shared/utils/excel-export'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const confirm = useConfirm()
const store = useApplicantStore()

// ─── Filters ──────────────────────────────────────────
const searchQuery = ref('')
let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null

const currentYear = new Date().getFullYear()
const selectedYear = ref<number | null>(currentYear)
const yearOptions = [
  { label: 'All Years', value: null },
  { label: String(currentYear), value: currentYear },
  { label: String(currentYear - 1), value: currentYear - 1 },
  { label: String(currentYear - 2), value: currentYear - 2 },
]

async function loadSelfRegistered() {
  store.setFilters({
    search: searchQuery.value.trim(),
    status: 'self_registered',
    gender: '',
    civil_status: '',
    nationality: '',
    quality_grade: '',
    assigned_staff_id: null,
    year: selectedYear.value ?? undefined,
  } as any)

  await store.fetchApplicants()
}

function onSearchInput() {
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(() => {
    store.setPage(1)
    store.fetchApplicants()
  }, 300)
}

function clearSearch() {
  searchQuery.value = ''
  store.setPage(1)
  loadSelfRegistered()
}

function onYearChange() {
  store.setPage(1)
  loadSelfRegistered()
}

function onPageChange(page: number) {
  store.setPage(page)
  store.fetchApplicants()
}

function onLimitChange(limit: number) {
  store.setLimit(limit)
  store.fetchApplicants()
}

onMounted(loadSelfRegistered)
onActivated(loadSelfRegistered)

watch(
  () => route.path,
  (newPath) => {
    if (newPath === '/applicants/self-registered') loadSelfRegistered()
  },
)

// ─── Real-time ────────────────────────────────────────
usePubNub([PubNubChannels.APPLICANTS], (msg) => {
  if (['applicant.status_changed', 'applicant.created', 'applicant.deleted'].includes(msg.event)) {
    loadSelfRegistered()
  }
})

// ─── Stats ────────────────────────────────────────────
const totalCount = computed(() => store.pagination?.total ?? store.applicants.length)
const skilledCount = computed(
  () => store.applicants.filter((a) => a.skill_category === 'skilled').length,
)
const readyDeployCount = computed(
  () =>
    store.applicants.filter(
      (a) =>
        Boolean((a as any).willing_to_be_deployed) ||
        Boolean(a.deployment?.willing_to_be_deployed),
    ).length,
)
const japanExpCount = computed(
  () =>
    store.applicants.filter(
      (a) =>
        Boolean((a as any).previous_japan_experience) ||
        Boolean(a.deployment?.previous_japan_experience),
    ).length,
)

// ─── Selection & Bulk ─────────────────────────────────
const selectedRows = ref<Applicant[]>([])
const bulkSubmitting = ref(false)
const hasSelection = computed(() => selectedRows.value.length > 0)

function clearSelection() {
  selectedRows.value = []
}

async function handleBulkApprove() {
  if (!hasSelection.value) return

  const ids = selectedRows.value.map((a) => a.id)
  confirm.require({
    header: 'Bulk Approve Applicants',
    message: `Approve and activate portal accounts for ${ids.length} selected applicant(s)?`,
    icon: 'pi pi-users text-emerald-600',
    acceptLabel: `Approve ${ids.length} Applicant(s)`,
    rejectLabel: 'Cancel',
    acceptClass: '!bg-emerald-600 !border-emerald-600 hover:!bg-emerald-700 !text-white !font-bold !text-xs',
    rejectClass: '!text-slate-600 !border-none !text-xs',
    accept: async () => {
      bulkSubmitting.value = true
      try {
        const count = await store.bulkAcceptSelfRegistered(ids)
        toast.add({
          severity: 'success',
          summary: 'Bulk Approval Complete',
          detail: `${count} applicant(s) approved and moved to Pending.`,
          life: 4000,
        })
        selectedRows.value = []
        loadSelfRegistered()
      } catch (e: any) {
        toast.add({
          severity: 'error',
          summary: 'Bulk Approval Failed',
          detail: e?.response?.data?.message ?? 'Some applicants could not be approved.',
          life: 4000,
        })
      } finally {
        bulkSubmitting.value = false
      }
    },
  })
}

// ─── Review Modal ─────────────────────────────────────
const showReviewDialog = ref(false)
const selectedApplicant = ref<Applicant | null>(null)
const startWithRejectPrompt = ref(false)
const isProcessing = ref(false)

function openReviewModal(applicant: Applicant) {
  selectedApplicant.value = applicant
  startWithRejectPrompt.value = false
  showReviewDialog.value = true
}

function openRejectPrompt(applicant: Applicant) {
  selectedApplicant.value = applicant
  startWithRejectPrompt.value = true
  showReviewDialog.value = true
}

async function handleApproveApplicant(applicant: Applicant) {
  isProcessing.value = true
  try {
    await store.acceptSelfRegistered(applicant.id)
    toast.add({
      severity: 'success',
      summary: 'Applicant Approved',
      detail: `${applicant.first_name} ${applicant.last_name} (${applicant.applicant_code}) is now in Pending status. Portal login enabled.`,
      life: 5000,
    })
    showReviewDialog.value = false
    await loadSelfRegistered()
  } catch (err: any) {
    toast.add({
      severity: 'error',
      summary: 'Approval Failed',
      detail: err?.response?.data?.message || 'Could not approve applicant',
      life: 4000,
    })
  } finally {
    isProcessing.value = false
  }
}

async function handleRejectApplicant({ applicant, reason }: { applicant: Applicant; reason: string }) {
  isProcessing.value = true
  try {
    await store.rejectApplicant(applicant.id, reason)
    toast.add({
      severity: 'info',
      summary: 'Applicant Rejected',
      detail: `${applicant.first_name} ${applicant.last_name} has been marked as rejected.`,
      life: 4000,
    })
    showReviewDialog.value = false
    await loadSelfRegistered()
  } catch (err: any) {
    toast.add({
      severity: 'error',
      summary: 'Rejection Failed',
      detail: err?.response?.data?.message || 'Could not reject applicant',
      life: 4000,
    })
  } finally {
    isProcessing.value = false
  }
}

// ─── Excel Export ─────────────────────────────────────
const showExportDialog = ref(false)
const exporting = ref(false)
const selectedColumnKeys = ref<string[]>([...DEFAULT_COLUMN_KEYS])

async function handleDownload() {
  if (store.applicants.length === 0) return
  exporting.value = true
  try {
    exportApplicantList(
      store.applicants,
      'self_registered_applicants',
      'Self-Registered Review Queue',
      selectedColumnKeys.value,
    )
    toast.add({
      severity: 'success',
      summary: 'Exported',
      detail: `${store.applicants.length} applicants exported to Excel.`,
      life: 3000,
    })
    showExportDialog.value = false
  } catch (err) {
    console.error('[Export]', err)
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-6 p-6 lg:p-8 max-w-[1400px] mx-auto w-full">
    <!-- Header -->
    <header class="flex items-start justify-between gap-4 flex-wrap pt-2">
      <div class="flex flex-col gap-1">
        <div class="flex items-center gap-2.5 flex-wrap">
          <h1 class="text-2xl sm:text-3xl font-serif font-semibold text-blueberry-800 tracking-tight flex items-center gap-2.5">
            <i class="pi pi-qrcode text-apricot-500 text-2xl" />
            Self-Registered Applicants
          </h1>
          <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-apricot-50 text-apricot-700 rounded-full text-xs font-semibold border border-apricot-200">
            <span class="relative flex h-2 w-2">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-apricot-400 opacity-75" />
              <span class="relative inline-flex rounded-full h-2 w-2 bg-apricot-500" />
            </span>
            Pending Review
          </span>
        </div>
        <p class="text-xs sm:text-sm text-blueberry-500">
          Review applicants registered via public link/QR code, verify their information, and approve them into the pipeline.
        </p>
      </div>

      <div class="flex items-center gap-2.5 flex-wrap">
        <div class="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-appleCore-200 shadow-xs">
          <span class="text-xs font-bold text-blueberry-700">Year:</span>
          <Select
            v-model="selectedYear"
            :options="yearOptions"
            option-label="label"
            option-value="value"
            placeholder="Year"
            class="!border-none !text-xs !p-0 !bg-transparent focus:!ring-0"
            size="small"
            @change="onYearChange"
          />
        </div>

        <AppButton
          label="Export Excel"
          icon="pi pi-file-excel"
          variant="neutral"
          outlined
          :disabled="store.applicants.length === 0"
          @click="showExportDialog = true"
        />

        <AppButton
          label="In-Progress List"
          icon="pi pi-users"
          variant="neutral"
          outlined
          class="!text-blueberry-700 !border-blueberry-200 hover:!bg-blueberry-50"
          @click="router.push('/applicants')"
        />

        <AppButton
          label="New Staff Applicant"
          icon="pi pi-plus"
          variant="accent"
          @click="router.push({ name: 'applicants.create' })"
        />
      </div>
    </header>

    <!-- Banner -->
    <div class="flex items-center gap-3 px-4 py-3 bg-amber-50/80 border border-amber-200/80 rounded-xl text-xs text-amber-900 shadow-xs">
      <i class="pi pi-info-circle text-amber-600 text-base shrink-0" />
      <span>
        When an applicant submits their details via self-registration, search their record below and click their name or the <strong>⋮</strong> menu to inspect their profile. Once approved, their status becomes <strong>Pending</strong> and their <strong>Applicant Portal Account</strong> is activated.
      </span>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <AppStatCard label="Pending Approval" :value="totalCount" icon="pi pi-qrcode" variant="blueberry" />
      <AppStatCard label="Skilled Candidates" :value="skilledCount" icon="pi pi-wrench" variant="apricot" />
      <AppStatCard label="Deployment Ready" :value="readyDeployCount" icon="pi pi-send" variant="citrus" />
      <AppStatCard label="Japan Experience" :value="japanExpCount" icon="pi pi-globe" variant="green" />
    </div>

    <!-- Search -->
    <div class="bg-white p-3 rounded-2xl border border-appleCore-100 shadow-xs flex items-center gap-2.5">
      <div class="relative flex-1">
        <i class="pi pi-search absolute left-3.5 top-1/2 -translate-y-1/2 text-blueberry-400 text-sm" />
        <InputText
          v-model="searchQuery"
          placeholder="Search applicant name, email, or applicant code (e.g. TC-2026-00015)..."
          class="w-full !pl-10 !pr-10 !py-2 !text-sm !rounded-xl !border-appleCore-200 focus:!border-apricot-500 focus:!ring-apricot-200"
          @input="onSearchInput"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="absolute right-3 top-1/2 -translate-y-1/2 text-blueberry-400 hover:text-blueberry-700"
          @click="clearSearch"
        >
          <i class="pi pi-times-circle text-sm" />
        </button>
      </div>
      <AppButton label="Search" icon="pi pi-search" variant="accent" class="!rounded-xl !px-5" @click="loadSelfRegistered" />
    </div>

    <!-- Bulk Action Bar -->
    <Transition name="slide-down">
      <div
        v-if="hasSelection"
        class="flex items-center justify-between px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl shadow-xs"
      >
        <div class="flex items-center gap-3">
          <span class="inline-flex items-center justify-center w-7 h-7 rounded-full bg-emerald-600 text-white text-xs font-bold">
            {{ selectedRows.length }}
          </span>
          <span class="text-sm font-medium text-emerald-900">
            applicant{{ selectedRows.length !== 1 ? 's' : '' }} selected
          </span>
        </div>
        <div class="flex items-center gap-2">
          <AppButton
            label="Approve Selected & Activate Accounts"
            icon="pi pi-check-circle"
            variant="accent"
            :loading="bulkSubmitting"
            class="!bg-emerald-600 !border-emerald-600 hover:!bg-emerald-700"
            @click="handleBulkApprove"
          />
          <Button label="Clear" text size="small" severity="secondary" @click="clearSelection" />
        </div>
      </div>
    </Transition>

    <!-- Table -->
    <SelfRegisteredTable
      :applicants="store.applicants"
      :selection="selectedRows"
      :loading="store.loading"
      :pagination="store.pagination"
      :search-query="searchQuery"
      @update:selection="selectedRows = $event"
      @review="openReviewModal"
      @approve="handleApproveApplicant"
      @reject="openRejectPrompt"
      @page-change="onPageChange"
      @limit-change="onLimitChange"
    />

    <!-- Review Dialog -->
    <SelfRegisteredReviewDialog
      v-model:visible="showReviewDialog"
      :applicant="selectedApplicant"
      :is-processing="isProcessing"
      :start-with-reject-prompt="startWithRejectPrompt"
      @approve="handleApproveApplicant"
      @reject="handleRejectApplicant"
    />

    <!-- Export Dialog -->
    <Dialog v-model:visible="showExportDialog" modal :draggable="false" :style="{ width: '500px' }">
      <template #header>
        <div class="flex items-center gap-2">
          <i class="pi pi-file-excel text-apricot-500 text-xl" />
          <span class="font-bold text-sm text-blueberry-800">Export Self-Registered Queue</span>
        </div>
      </template>
      <div class="p-4 space-y-3">
        <p class="text-xs text-blueberry-600">
          Download the current list of <strong>{{ store.applicants.length }}</strong> self-registered entries into an Excel (.xlsx) spreadsheet.
        </p>
      </div>
      <template #footer>
        <Button label="Cancel" text severity="secondary" size="small" @click="showExportDialog = false" />
        <Button
          label="Download Excel"
          icon="pi pi-file-excel"
          :loading="exporting"
          class="!bg-apricot-500 hover:!bg-apricot-600 !border-apricot-500 !text-white !text-xs"
          @click="handleDownload"
        />
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.2s ease;
}
.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>