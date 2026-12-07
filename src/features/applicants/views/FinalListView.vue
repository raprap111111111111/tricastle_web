<!-- src/features/applicants/views/FinalListView.vue -->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import axios from 'axios'

import Skeleton from 'primevue/skeleton'
import Button from 'primevue/button'
import { useToast } from 'primevue/usetoast'
import { AppCard } from '@shared/ui'

import { useAuthStore } from '@/features/auth/stores/auth.store'
import { useApplicantStore } from '../stores/applicant.store'
import { useBatchStore } from '@features/batches/stores/batch.store'
import { useCompanyStore } from '@features/companies/stores/company.store'
import ApplicantTable from '../components/ApplicantTable.vue'
import type { BatchSummary } from '../types'

// 🚀 Deployment
import BulkDeployDialog from '@features/deployments/components/BulkDeployDialog.vue'
import { useDeployments } from '@features/deployments/composables/useDeployments'
import { useDeploymentStore } from '@features/deployments/stores/deployment.store'
import type { DeployApplicantPayload } from '@features/deployments/types'

// 🏷️ Batch Group Assignment
import AssignGroupDialog from '../components/final-list/AssignGroupDialog.vue'

// 🛡️ Insurance Export
import InsuranceExportDialog from '../components/insurance/InsuranceExportDialog.vue'
import { useInsuranceExport } from '../composables/useInsuranceExport'

// 🎓 PDOS Export
import PdosExportDialog from '../components/pdos/PdosExportDialog.vue'
import { usePdosExport } from '../composables/usePdosExport'

// 📚 Composables
import { useFinalListFilters } from '../composables/useFinalListFilters'
import { useFinalListStats } from '../composables/useFinalListStats'
import { useExcelExportDialog } from '../composables/useExcelExportDialog'
import { useBulkAISDialog } from '../composables/useBulkAISDialog'

// 🧩 Child components
import FinalListHeader from '../components/final-list/FinalListHeader.vue'
import FinalListStats from '../components/final-list/FinalListStats.vue'
import FinalListFilterBar from '../components/final-list/FinalListFilterBar.vue'
import FinalListBulkActionsBar from '../components/final-list/FinalListBulkActionsBar.vue'
import AdvancedFiltersDialog from '../components/final-list/AdvancedFiltersDialog.vue'
import ExcelExportDialog from '../components/final-list/ExcelExportDialog.vue'
import BulkAISDialog from '../components/final-list/BulkAISDialog.vue'

// 🇯🇵 Visa Export
import VisaExportDialog from '../components/visa/VisaExportDialog.vue'
import { useVisaDownload } from '@features/visa/composables/useVisaDownload'

// ═══════════════════════════════════════════════════════════════════════════
// SETUP
// ═══════════════════════════════════════════════════════════════════════════

const authStore = useAuthStore()
const store = useApplicantStore()
const batchStore = useBatchStore()
const companyStore = useCompanyStore()
const deploymentStore = useDeploymentStore()
const { handleBulkDeploy } = useDeployments()
const insurance = useInsuranceExport()
const pdos = usePdosExport()
const visa = useVisaDownload()
const showVisaExportDialog = ref(false)
const toast = useToast()
const router = useRouter()
const route = useRoute()

// ⚡ Resolve base API URL (e.g. http://localhost:8089/api/v1)
const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8089/api/v1').replace(/\/+$/, '')

// ─── Filters composable ─────────────────────────────────────────────────────
const filters = useFinalListFilters()

// ═══════════════════════════════════════════════════════════════════════════
// MULTI-PAGE SELECTION
// ═══════════════════════════════════════════════════════════════════════════

const selectedIds = ref<number[]>([])
const selectedApplicantsById = ref<Record<number, any>>({})

/**
 * Smart Selection Handler:
 * Preserves selections from OTHER pages while toggling selections on the CURRENT page.
 */
function onSelectedIdsUpdate(emittedIds: number[]): void {
  const currentPageIds = new Set(store.applicants.map((a) => a.id))

  // 1. Keep selected IDs from OTHER pages
  const otherPagesSelected = selectedIds.value.filter((id) => !currentPageIds.has(id))

  // 2. Get selected IDs for the CURRENT page
  const currentPageSelected = emittedIds.filter((id) => currentPageIds.has(id))

  // 3. Merge both so previous pages are never lost
  selectedIds.value = [...otherPagesSelected, ...currentPageSelected]

  // 4. Cache full applicant objects for modal preview
  store.applicants.forEach((applicant) => {
    if (currentPageSelected.includes(applicant.id)) {
      selectedApplicantsById.value[applicant.id] = applicant
    }
  })
}

function clearSelection(): void {
  selectedIds.value = []
  selectedApplicantsById.value = {}
}

// ═══════════════════════════════════════════════════════════════════════════
// GROUP OPTIONS (depends on selected batch)
// ═══════════════════════════════════════════════════════════════════════════

const groupFilterOptions = ref<{ label: string; value: number | null; color?: string }[]>([
  { label: 'All Groups', value: null },
])

async function loadGroupsForBatch(
  batchId: number | null,
  { clearGroup = true } = {},
): Promise<void> {
  if (clearGroup) filters.selectedGroupId.value = null

  if (!batchId) {
    groupFilterOptions.value = [{ label: 'All Groups', value: null }]
    return
  }

  try {
    const token = authStore.token || localStorage.getItem('access_token') || ''
    const res = await axios.get(`${API_BASE}/batches/${batchId}/groups`, {
      headers: {
        Authorization: token ? `Bearer ${token}` : '',
        Accept: 'application/json',
      },
    })

    const rows = res.data?.data ?? res.data ?? []
    groupFilterOptions.value = [
      { label: 'All Groups', value: null },
      ...rows.map((g: any) => ({
        label: g.name,
        value: g.id,
        color: g.color ?? '#94a3b8',
      })),
    ]
  } catch (e) {
    console.error('Failed to load groups for filter', e)
    groupFilterOptions.value = [{ label: 'All Groups', value: null }]
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// DATA FETCHING
// ═══════════════════════════════════════════════════════════════════════════

async function fetchFinalList(targetPage?: number | null): Promise<void> {
  const adv = filters.appliedAdvanced.value

  const pageToFetch = targetPage ?? store.filters.page ?? 1
  const limitToFetch = store.filters.limit ?? 10

  store.setFilters({
    status: 'final_list',
    exclude_statuses: '',
    search: filters.searchQuery.value.trim(),
    batch_id: filters.selectedBatchId.value ?? undefined,
    group_id: filters.selectedGroupId.value ?? undefined,
    gender: adv.gender,
    civil_status: adv.civil_status,
    nationality: adv.nationality,
    quality_grade: adv.quality_grade,
    city: adv.city,
    province: adv.province,
    address: adv.address,
    skill_category: adv.skill_category,
    jlpt_level: adv.jlpt_level,
    willing_to_be_deployed: adv.willing_to_be_deployed ? adv.willing_to_be_deployed === 'true' : '',
    japan_deployment_ready: adv.japan_deployment_ready ? adv.japan_deployment_ready === 'true' : '',
    previous_japan_experience: adv.previous_japan_experience ? adv.previous_japan_experience === 'true' : '',
    ssw_eligible: adv.ssw_eligible ? adv.ssw_eligible === 'true' : '',
    company_id: adv.company_id || undefined,
    company_category_id: adv.company_category_id || undefined,

    limit: limitToFetch,
    page: pageToFetch,
    offset: (pageToFetch - 1) * limitToFetch,
  } as any)

  await store.fetchApplicants()

  // Pre-cache current page applicants if already selected
  store.applicants.forEach((applicant) => {
    if (selectedIds.value.includes(applicant.id)) {
      selectedApplicantsById.value[applicant.id] = applicant
    }
  })
}

async function loadAllBatches(): Promise<void> {
  try {
    const token = authStore.token || localStorage.getItem('access_token') || ''
    let allBatches: any[] = []
    let page = 1
    let keepGoing = true

    while (keepGoing) {
      const res = await axios.get(`${API_BASE}/batches`, {
        params: { limit: 100, page },
        headers: {
          Authorization: token ? `Bearer ${token}` : '',
          Accept: 'application/json',
        },
      })

      const rows = res.data?.data ?? res.data?.records ?? res.data ?? []
      if (!Array.isArray(rows) || rows.length === 0) break

      allBatches = allBatches.concat(rows)
      keepGoing = rows.length === 100
      page++
    }

    if (allBatches.length > 0) {
      batchStore.batches = allBatches
    }
  } catch {
    batchStore.setFilters({ limit: 100 })
    await batchStore.fetchBatches()
  }
}

// ⚡ Load ALL companies (store first, axios fallback)
async function loadAllCompanies(): Promise<void> {
  try {
    await companyStore.fetchActiveCompanies()
  } catch {
    // ignore — fallback below
  }

  // If store still empty, paginate raw API
  if (!companyStore.activeCompanies?.length && !companyStore.companies?.length) {
    try {
      const token = authStore.token || localStorage.getItem('access_token') || ''
      let all: any[] = []
      let page = 1
      let keepGoing = true

      while (keepGoing) {
        const res = await axios.get(`${API_BASE}/companies`, {
          params: { limit: 100, page, is_active: true },
          headers: {
            Authorization: token ? `Bearer ${token}` : '',
            Accept: 'application/json',
          },
        })
        const rows = res.data?.data ?? res.data?.records ?? res.data ?? []
        if (!Array.isArray(rows) || rows.length === 0) break
        all = all.concat(rows)
        keepGoing = rows.length === 100
        page++
      }

      if (all.length > 0) {
        if ('activeCompanies' in companyStore) {
          ; (companyStore as any).activeCompanies = all
        }
        if ('companies' in companyStore) {
          ; (companyStore as any).companies = all
        }
      }
    } catch (e) {
      console.error('Failed to load companies for filters', e)
    }
  }
}

onMounted(async () => {
  if (route.query.search) filters.searchQuery.value = String(route.query.search)
  if (route.query.batch_id) filters.selectedBatchId.value = Number(route.query.batch_id)
  if (route.query.gender) filters.appliedAdvanced.value.gender = String(route.query.gender)
  if (route.query.province) filters.appliedAdvanced.value.province = String(route.query.province)

  // Load groups for the restored batch WITHOUT wiping group_id from the URL
  await loadGroupsForBatch(filters.selectedBatchId.value, { clearGroup: false })
  if (route.query.group_id) {
    filters.selectedGroupId.value = Number(route.query.group_id)
  }

  await Promise.all([
    fetchFinalList(1),
    filters.fetchAllProvinces(),
    loadAllBatches(),
    loadAllCompanies(),
  ])
})

// When batch changes AFTER mount → reload groups and clear group
watch(
  () => filters.selectedBatchId.value,
  async (batchId, prev) => {
    if (batchId === prev) return
    await loadGroupsForBatch(batchId, { clearGroup: true })
  },
)

// Debounced watch prevents double-fetch when batch change clears group
let filterDebounceTimer: ReturnType<typeof setTimeout> | null = null

watch(
  [filters.searchQuery, filters.selectedBatchId, filters.selectedGroupId, filters.appliedAdvanced],
  () => {
    if (filterDebounceTimer) clearTimeout(filterDebounceTimer)
    filterDebounceTimer = setTimeout(() => {
      store.setPage(1)

      router.replace({
        query: {
          ...route.query,
          search: filters.searchQuery.value.trim() || undefined,
          batch_id: filters.selectedBatchId.value ?? undefined,
          group_id: filters.selectedGroupId.value ?? undefined,
          gender: filters.appliedAdvanced.value.gender || undefined,
          province: filters.appliedAdvanced.value.province || undefined,
        },
      })

      fetchFinalList(1)
    }, 350)
  },
  { deep: true },
)

// Pagination Handlers
async function onPageChange(page: number): Promise<void> {
  store.setPage(page)
  await fetchFinalList(page)
}

async function onLimitChange(limit: number): Promise<void> {
  store.setLimit(limit)
  await fetchFinalList(1)
}

// ═══════════════════════════════════════════════════════════════════════════
// BATCH OPTIONS & AUTO DEFAULT TARGET BATCH
// ═══════════════════════════════════════════════════════════════════════════

const availableBatches = computed<BatchSummary[]>(
  () =>
    [...batchStore.batches].sort((a, b) => {
      if (a.is_active && !b.is_active) return -1
      if (!a.is_active && b.is_active) return 1
      return a.name.localeCompare(b.name)
    }) as any,
)

const batchOptions = computed(() => {
  const countMap = new Map<number, number>()
  store.applicants.forEach((a) => {
    a.applicant_batches?.forEach((ab) => {
      if (ab.batch_id) countMap.set(ab.batch_id, (countMap.get(ab.batch_id) ?? 0) + 1)
    })
  })

  const items = availableBatches.value.map((b) => ({
    label: `${b.name} (#${b.batch_number})${b.is_active ? ' • Active' : ''}`,
    value: b.id,
    isActive: b.is_active ?? false,
    applicantCount: countMap.get(b.id) ?? 0,
  }))

  return [
    { label: 'All Batches', value: null, isActive: false, applicantCount: 0 },
    ...items,
  ]
})

// ─── Company & Category options for advanced filters ──────────────────────
const companySource = computed<any[]>(() => {
  const active = (companyStore as any).activeCompanies
  const all = (companyStore as any).companies
  if (Array.isArray(active) && active.length > 0) return active
  if (Array.isArray(all) && all.length > 0) return all
  return []
})

const companyOptions = computed(() => [
  { label: 'All Companies', value: '' },
  ...companySource.value.map((c: any) => ({
    label: c.name ?? c.company_name ?? `#${c.id}`,
    value: String(c.id),
  })),
])

const companyCategoryOptions = computed(() => {
  const seen = new Map<string, { label: string; value: string }>()
  companySource.value.forEach((c: any) => {
    const cat = c.category ?? c.company_category ?? c.companyCategory
    if (cat?.id != null) {
      const id = String(cat.id)
      if (!seen.has(id)) {
        seen.set(id, { label: cat.name ?? cat.label ?? id, value: id })
      }
    }
  })
  return [{ label: 'All Categories', value: '' }, ...Array.from(seen.values())]
})

// Auto-detect batch ID for assign group modal when no batch filter is selected
const defaultAssignBatchId = computed<number | null>(() => {
  if (filters.selectedBatchId.value) return filters.selectedBatchId.value
  const firstApp = Object.values(selectedApplicantsById.value)[0] as any
  return firstApp?.applicant_batches?.[0]?.batch_id ?? null
})

// ═══════════════════════════════════════════════════════════════════════════
// STATS & FILTERS
// ═══════════════════════════════════════════════════════════════════════════

const stats = useFinalListStats(computed(() => store.applicants))

const activeFilters = computed(() => {
  const list: { key: string; label: string; value: string }[] = []

  if (filters.searchQuery.value.trim()) {
    list.push({ key: 'search', label: 'Search', value: filters.searchQuery.value })
  }
  if (filters.selectedBatchId.value !== null) {
    const found = batchOptions.value.find((o) => o.value === filters.selectedBatchId.value)
    if (found) list.push({ key: 'batch', label: 'Batch', value: found.label })
  }
  if (filters.selectedGroupId.value !== null) {
    const found = groupFilterOptions.value.find((o) => o.value === filters.selectedGroupId.value)
    if (found) list.push({ key: 'group', label: 'Group', value: found.label })
  }

  const adv = filters.appliedAdvanced.value
  if (adv.gender) list.push({ key: 'gender', label: 'Gender', value: adv.gender })
  if (adv.civil_status) list.push({ key: 'civil_status', label: 'Civil', value: adv.civil_status })
  if (adv.nationality) list.push({ key: 'nationality', label: 'Nationality', value: adv.nationality })
  if (adv.quality_grade) list.push({ key: 'quality_grade', label: 'Grade', value: adv.quality_grade })
  if (adv.city) list.push({ key: 'city', label: 'City', value: adv.city })
  if (adv.province) list.push({ key: 'province', label: 'Province', value: adv.province })
  if (adv.address) list.push({ key: 'address', label: 'Address', value: adv.address })
  if (adv.skill_category) list.push({ key: 'skill_category', label: 'Skill', value: adv.skill_category })
  if (adv.jlpt_level) list.push({ key: 'jlpt_level', label: 'JLPT', value: adv.jlpt_level })
  if (adv.willing_to_be_deployed) list.push({ key: 'willing_to_be_deployed', label: 'Willing', value: adv.willing_to_be_deployed === 'true' ? 'Yes' : 'No' })
  if (adv.japan_deployment_ready) list.push({ key: 'japan_deployment_ready', label: 'JP Ready', value: adv.japan_deployment_ready === 'true' ? 'Yes' : 'No' })
  if (adv.previous_japan_experience) list.push({ key: 'previous_japan_experience', label: 'JP Experience', value: adv.previous_japan_experience === 'true' ? 'Yes' : 'No' })
  if (adv.ssw_eligible) list.push({ key: 'ssw_eligible', label: 'SSW', value: adv.ssw_eligible === 'true' ? 'Yes' : 'No' })

  return list
})

function removeFilter(key: string): void {
  switch (key) {
    case 'search': filters.searchQuery.value = ''; break
    case 'batch':
      filters.selectedBatchId.value = null
      break
    case 'group': filters.selectedGroupId.value = null; break
    case 'gender': filters.gender.value = ''; break
    case 'civil_status': filters.civilStatus.value = ''; break
    case 'nationality': filters.nationality.value = ''; break
    case 'quality_grade': filters.qualityGrade.value = ''; break
    case 'city': filters.city.value = ''; break
    case 'province':
      filters.province.value = ''
      filters.psgcCities.value = []
      filters.city.value = ''
      delete filters.appliedAdvanced.value.city
      break
    case 'address': filters.address.value = ''; break
    case 'skill_category': filters.skillCategory.value = ''; break
    case 'jlpt_level': filters.jlptLevel.value = ''; break
    case 'willing_to_be_deployed': filters.willingToBeDeployed.value = ''; break
    case 'japan_deployment_ready': filters.japanDeploymentReady.value = ''; break
    case 'previous_japan_experience': filters.previousJapanExperience.value = ''; break
    case 'ssw_eligible': filters.sswEligible.value = ''; break
  }
  delete filters.appliedAdvanced.value[key as keyof typeof filters.appliedAdvanced.value]
}

function resetFilters(): void {
  filters.resetAll()
  clearSelection()
  store.setPage(1)
  fetchFinalList(1)
}

function goBack(): void {
  if (window.history.state?.back) {
    router.back()
  } else {
    router.push({ name: 'applicants.index' })
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// BULK DEPLOY & ASSIGN GROUP
// ═══════════════════════════════════════════════════════════════════════════

const bulkDeployDialog = ref(false)
const showAssignGroupDialog = ref(false)
const assigningGroup = ref(false)

const selectedApplicantBatchIds = computed<number[]>(() =>
  Object.values(selectedApplicantsById.value)
    .map((a: any) => a?.applicant_batches?.[0]?.id)
    .filter((id): id is number => id !== undefined),
)

const deployableCount = computed(() => selectedApplicantBatchIds.value.length)
const nonDeployableCount = computed(() => selectedIds.value.length - deployableCount.value)

function openBulkDeploy(): void {
  if (selectedApplicantBatchIds.value.length === 0) return
  bulkDeployDialog.value = true
}

function openAssignGroup(): void {
  if (selectedIds.value.length === 0) {
    toast.add({
      severity: 'warn',
      summary: 'No applicants selected',
      detail: 'Please select applicants from the table first.',
      life: 3000,
    })
    return
  }
  if (selectedApplicantBatchIds.value.length === 0) {
    toast.add({
      severity: 'warn',
      summary: 'No Batch Membership',
      detail: 'Selected applicants must belong to a batch before grouping.',
      life: 3500,
    })
    return
  }
  showAssignGroupDialog.value = true
}

async function handleAssignGroup(payload: { batchId: number; groupId: number }): Promise<void> {
  assigningGroup.value = true
  try {
    const token = authStore.token || localStorage.getItem('access_token') || ''
    const url = `${API_BASE}/batches/${payload.batchId}/groups/${payload.groupId}/assign`

    const res = await axios.post(
      url,
      {
        applicant_batch_ids: selectedApplicantBatchIds.value,
      },
      {
        headers: {
          Authorization: token ? `Bearer ${token}` : '',
          Accept: 'application/json',
        },
      },
    )

    toast.add({
      severity: 'success',
      summary: 'Group Assigned',
      detail: res.data?.message ?? 'Applicants assigned to group successfully.',
      life: 3000,
    })

    showAssignGroupDialog.value = false
    clearSelection()

    await loadGroupsForBatch(payload.batchId, { clearGroup: false })
    await fetchFinalList()
  } catch (err: any) {
    const message = err.response?.data?.message || err.message || 'Could not assign group.'
    toast.add({
      severity: 'error',
      summary: 'Assignment Failed',
      detail: message,
      life: 4000,
    })
  } finally {
    assigningGroup.value = false
  }
}

async function onBulkDeploySubmit(payload: DeployApplicantPayload): Promise<void> {
  const success = await handleBulkDeploy({
    ...payload,
    applicant_batch_ids: selectedApplicantBatchIds.value,
  })
  if (success) {
    bulkDeployDialog.value = false
    clearSelection()
    await fetchFinalList(1)
  }
}

async function onDelete(id: number): Promise<void> {
  try {
    await store.deleteApplicant(id)
    selectedIds.value = selectedIds.value.filter((selectedId) => selectedId !== id)
    delete selectedApplicantsById.value[id]

    const currentPage = store.pagination?.current_page ?? store.filters.page ?? 1
    const isNowEmptyPage = store.applicants.length === 0 && currentPage > 1
    const targetPage = isNowEmptyPage ? currentPage - 1 : currentPage

    await fetchFinalList(targetPage)

    toast.add({
      severity: 'success',
      summary: 'Applicant Deleted',
      detail: 'Applicant was successfully removed.',
      life: 3000,
    })
  } catch (e: any) {
    toast.add({
      severity: 'error',
      summary: 'Delete Failed',
      detail: store.error ?? e?.response?.data?.message ?? 'Failed to delete applicant',
      life: 4000,
    })
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// EXCEL EXPORT + BULK AIS
// ═══════════════════════════════════════════════════════════════════════════

const excel = useExcelExportDialog(
  computed(() => store.applicants),
  computed(() => store.applicants),
  availableBatches,
  filters.selectedBatchId,
  filters.appliedAdvanced,
)

const bulkAIS = useBulkAISDialog(
  computed(() => store.applicants),
  computed(() => store.applicants),
  selectedIds,
  filters.selectedBatchId,
)

// ═══════════════════════════════════════════════════════════════════════════
// MIGRANT WORKER INSURANCE & PDOS
// ═══════════════════════════════════════════════════════════════════════════

async function openInsuranceExport(): Promise<void> {
  if (companyStore.activeCompanies.length === 0) {
    await companyStore.fetchActiveCompanies()
  }

  const selectedApplicants = selectedIds.value.map((id) => {
    return selectedApplicantsById.value[id] ?? { id, full_name: `Applicant #${id}` }
  })

  if (selectedApplicants.length === 0) {
    toast.add({
      severity: 'warn',
      summary: 'No applicants selected',
      detail: 'Please select applicants from the table first.',
      life: 3000,
    })
    return
  }

  insurance.open(selectedApplicants as any)
}

// ── 🇯🇵 Visa Bulk Export ───────────────────────────────────────────
function openVisaExport(): void {
  if (selectedIds.value.length === 0) {
    toast.add({
      severity: 'warn',
      summary: 'No applicants selected',
      detail: 'Please select applicants from the table first.',
      life: 3000,
    })
    return
  }
  showVisaExportDialog.value = true
}

async function handleVisaExportSubmit(payload: any): Promise<void> {
  await visa.generateBulk(selectedIds.value, payload)
  showVisaExportDialog.value = false
}

// ═══════════════════════════════════════════════════════════════════════════
// 🎓 PDOS CERTIFICATE EXPORT
// ═══════════════════════════════════════════════════════════════════════════

function openPdosExport(): void {
  if (selectedIds.value.length === 0) {
    toast.add({
      severity: 'warn',
      summary: 'No applicants selected',
      detail: 'Please select applicants from the table to generate PDOS certificates.',
      life: 3000,
    })
    return
  }
  pdos.open(selectedIds.value)
}
</script>

<template>
  <div class="flex flex-col gap-6 p-8 max-w-[1400px] mx-auto">
    <!-- Header -->
    <FinalListHeader :loading="store.loading" :has-applicants="store.applicants.length > 0" @back="goBack"
      @refresh="fetchFinalList()" @export="excel.openExportDialog" @bulk-a-i-s="bulkAIS.openBulkAISDialog" />

    <!-- Stats -->
    <FinalListStats :total="stats.totalFinalList.value" :month="stats.thisMonthCount.value"
      :week="stats.thisWeekCount.value" :japan-ready="stats.japanReadyCount.value" />

    <!-- Filter Bar -->
    <FinalListFilterBar :search-query="filters.searchQuery.value" :selected-batch-id="filters.selectedBatchId.value"
      :batch-options="batchOptions" :selected-group-id="filters.selectedGroupId.value"
      :group-options="groupFilterOptions" :applied-advanced-count="filters.appliedAdvancedCount.value"
      :has-filters="filters.hasFilters.value" :active-filters="activeFilters"
      @update:search-query="filters.searchQuery.value = $event"
      @update:selected-batch-id="filters.selectedBatchId.value = $event"
      @update:selected-group-id="filters.selectedGroupId.value = $event" @search="fetchFinalList(1)"
      @open-advanced="filters.showAdvanced.value = true" @reset-all="resetFilters" @remove-filter="removeFilter" />

    <!-- Bulk Actions Bar -->
    <FinalListBulkActionsBar :selected-count="selectedIds.length" :deployable-count="deployableCount"
      :non-deployable-count="nonDeployableCount" :submitting="deploymentStore.submitting" @clear="clearSelection"
      @deploy="openBulkDeploy" @assign-group="openAssignGroup" @export-insurance="openInsuranceExport"
      @export-visa="openVisaExport" @export-pdos="openPdosExport" />

    <!-- Table -->
    <template v-if="store.loading && store.applicants.length === 0">
      <Skeleton height="400px" border-radius="16px" />
    </template>

    <AppCard v-else :padding="'none'" :shadow="'soft'">
      <ApplicantTable :applicants="store.applicants" :pagination="store.pagination" :loading="store.loading"
        :submitting="false" :selectable="true" :selected-ids="selectedIds" @update:selected-ids="onSelectedIdsUpdate"
        @page-change="onPageChange" @limit-change="onLimitChange" @delete="onDelete"
        @clear-selection="clearSelection" />
    </AppCard>

    <!-- Empty state -->
    <div v-if="store.applicants.length === 0 && !store.loading && filters.hasFilters.value"
      class="text-center py-8 bg-white border border-dashed border-appleCore-200 rounded-xl">
      <i class="pi pi-filter-slash text-3xl text-blueberry-300 mb-2" />
      <p class="text-sm text-blueberry-500 mb-2">No applicants match your search criteria</p>
      <Button label="Clear Filters" icon="pi pi-times" text @click="resetFilters" />
    </div>

    <!-- Dialogs -->
    <AdvancedFiltersDialog v-if="filters.showAdvanced.value" v-model:visible="filters.showAdvanced.value"
      v-model:gender="filters.gender.value" v-model:civil-status="filters.civilStatus.value"
      v-model:nationality="filters.nationality.value" v-model:quality-grade="filters.qualityGrade.value"
      v-model:city="filters.city.value" v-model:province="filters.province.value"
      v-model:address="filters.address.value" v-model:skill-category="filters.skillCategory.value"
      v-model:jlpt-level="filters.jlptLevel.value" v-model:willing-to-be-deployed="filters.willingToBeDeployed.value"
      v-model:japan-deployment-ready="filters.japanDeploymentReady.value"
      v-model:previous-japan-experience="filters.previousJapanExperience.value"
      v-model:ssw-eligible="filters.sswEligible.value" v-model:company="filters.company.value"
      v-model:company-category="filters.companyCategory.value" :gender-options="filters.genderOptions"
      :civil-status-options="filters.civilStatusOptions" :nationality-options="filters.nationalityOptions"
      :quality-grade-options="filters.qualityGradeOptions" :skill-category-options="filters.skillCategoryOptions"
      :jlpt-level-options="filters.jlptLevelOptions" :boolean-options="filters.booleanOptions"
      :company-options="companyOptions" :company-category-options="companyCategoryOptions"
      :province-options="filters.provinceOptions.value" :city-options="filters.cityOptions.value"
      :psgc-provinces="filters.psgcProvinces.value" :psgc-cities="filters.psgcCities.value"
      :loading-provinces="filters.loadingProvinces.value" :loading-cities="filters.loadingCities.value"
      :staged-advanced-count="filters.stagedAdvancedCount.value" :has-unsaved-changes="filters.hasUnsavedChanges.value"
      @apply="filters.applyAdvanced" @clear="filters.clearAdvanced" />

    <ExcelExportDialog v-if="excel.showExportDialog.value" v-model:visible="excel.showExportDialog.value"
      v-model:export-scope="excel.exportScope.value" v-model:export-batch-id="excel.exportBatchId.value"
      v-model:export-location="excel.exportLocation.value" v-model:export-status="excel.exportStatus.value"
      :exporting="excel.exporting.value" :filtered-count="store.applicants.length"
      :export-count="excel.exportApplicants.value.length" :available-batches="availableBatches"
      :available-locations="excel.availableLocations.value" :available-statuses="excel.availableStatuses.value"
      :selected-column-keys="excel.selectedColumnKeys.value" :column-groups="excel.columnGroups.value"
      :all-columns="excel.ALL_COLUMNS" @toggle-column="excel.toggleColumn" @toggle-group="excel.toggleGroup"
      @apply-preset="excel.applyPreset" @select-all="excel.selectAllColumns" @clear-all="excel.clearAllColumns"
      @download="excel.handleDownload" />

    <BulkAISDialog v-if="bulkAIS.showBulkAISDialog.value" v-model:visible="bulkAIS.showBulkAISDialog.value"
      v-model:source="bulkAIS.bulkAISSource.value" v-model:batch-id="bulkAIS.bulkAISBatchId.value"
      v-model:mode="bulkAIS.bulkAISMode.value" :generating="bulkAIS.bulkAISGenerating.value"
      :progress="bulkAIS.bulkAISProgress.value" :selected-count="selectedIds.length"
      :filtered-count="store.applicants.length" :applicants-count="bulkAIS.bulkAISApplicants.value.length"
      :available-batches="availableBatches" @generate="bulkAIS.handleBulkAISGenerate"
      @close="bulkAIS.closeBulkAISDialog" />

    <BulkDeployDialog v-if="bulkDeployDialog" v-model:visible="bulkDeployDialog"
      :applicant-batch-ids="selectedApplicantBatchIds" :submitting="deploymentStore.submitting"
      @submit="onBulkDeploySubmit" />

    <!-- 🏷️ ASSIGN BATCH GROUP DIALOG -->
    <AssignGroupDialog v-if="showAssignGroupDialog" v-model:visible="showAssignGroupDialog"
      :selected-count="selectedIds.length" :batch-options="batchOptions" :default-batch-id="defaultAssignBatchId"
      :submitting="assigningGroup" @submit="handleAssignGroup" />

    <!-- Insurance Dialog -->
    <InsuranceExportDialog v-if="insurance.isDialogOpen.value" v-model:visible="insurance.isDialogOpen.value"
      :is-exporting="insurance.isExporting.value" :is-loading-details="insurance.isLoadingDetails.value"
      v-model:departure-date="insurance.departureDate.value" v-model:sort-by="insurance.sortBy.value"
      :rows="insurance.rows.value" :missing-fields="insurance.missingFields.value" :is-valid="insurance.isValid.value"
      :error-message="insurance.errorMessage.value" @close="insurance.close" @submit="insurance.submit" />

    <!-- 🇯🇵 Visa Export Dialog -->
    <VisaExportDialog v-if="showVisaExportDialog" v-model:visible="showVisaExportDialog"
      :is-exporting="visa.generating.value" :applicant-count="selectedIds.length" @close="showVisaExportDialog = false"
      @submit="handleVisaExportSubmit" />

    <!-- PDOS Dialog -->
    <PdosExportDialog v-if="pdos.isDialogOpen.value" v-model:visible="pdos.isDialogOpen.value"
      v-model:pdos-date="pdos.pdosDate.value" :is-exporting="pdos.isExporting.value"
      :applicant-count="selectedIds.length" @close="pdos.close" @submit="pdos.submit" />
  </div>
</template>