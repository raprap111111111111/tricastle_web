<!-- src/features/applicants/components/self-registered/SelfRegisteredTable.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import Menu from 'primevue/menu'
import { AppCard } from '@shared/ui'
import AppPagination from '@shared/ui/table/AppPagination.vue'
import type { Applicant, Pagination } from '../../types'

interface Props {
  applicants: Applicant[]
  loading: boolean
  pagination?: Pagination | null
  selection: Applicant[]
  searchQuery?: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'update:selection', value: Applicant[]): void
  (e: 'review', applicant: Applicant): void
  (e: 'approve', applicant: Applicant): void
  (e: 'reject', applicant: Applicant): void
  (e: 'page-change', page: number): void
  (e: 'limit-change', limit: number): void
}>()

// ─── Selection ────────────────────────────────────────
const selectedRows = computed({
  get: () => props.selection,
  set: (val: Applicant[]) => emit('update:selection', val),
})

// ─── 3-Dot Actions Menu ───────────────────────────────
const menuRefs = ref<Record<number, InstanceType<typeof Menu> | null>>({})
const activeMenuApplicant = ref<Applicant | null>(null)

function toggleMenu(event: Event, applicant: Applicant) {
  activeMenuApplicant.value = applicant
  menuRefs.value[applicant.id]?.toggle(event)
}

const menuItems = computed(() => {
  const a = activeMenuApplicant.value
  if (!a) return []

  return [
    {
      label: 'Review & Approve',
      icon: 'pi pi-id-card',
      command: () => emit('review', a),
    },
    {
      label: 'Quick Approve',
      icon: 'pi pi-check',
      class: '!text-emerald-600',
      command: () => emit('approve', a),
    },
    { separator: true },
    {
      label: 'Reject',
      icon: 'pi pi-times-circle',
      class: '!text-red-600',
      command: () => emit('reject', a),
    },
  ]
})

// ─── Display Helpers ──────────────────────────────────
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
  <AppCard :padding="'none'" :shadow="'soft'">
    <div class="w-full overflow-hidden">
      <DataTable
        v-model:selection="selectedRows"
        :value="applicants"
        :loading="loading"
        data-key="id"
        class="!border-none w-full"
        size="small"
        :row-hover="true"
        :pt="{
          table: '!w-full !table-auto text-xs',
          header: '!bg-appleCore-50/50 !text-blueberry-600 !font-semibold !text-[11px] !uppercase !tracking-wider',
          headerRow: '!bg-appleCore-50/50 !border-b !border-appleCore-100',
          headerCell: '!py-3 !px-3',
          bodyRow: 'hover:!bg-appleCore-50/40 !border-b !border-appleCore-100/60 transition-colors',
          bodyCell: '!py-2.5 !px-3',
        }"
      >
        <template #empty>
          <div class="p-12 text-center text-blueberry-400 flex flex-col items-center justify-center gap-2">
            <i class="pi pi-users text-4xl text-appleCore-300" />
            <p class="text-base font-semibold text-blueberry-700">No self-registered applicants pending approval</p>
            <p class="text-xs text-blueberry-400">
              {{ searchQuery ? `No matches found for "${searchQuery}".` : 'New online registrations will appear here automatically.' }}
            </p>
          </div>
        </template>

        <!-- Checkbox Column -->
        <Column
          selection-mode="multiple"
          header-style="width: 44px; text-align: center"
          body-style="width: 44px; text-align: center"
        />

        <!-- Applicant Column (with Code Badge) -->
        <Column header="Applicant" header-style="min-width: 220px;">
          <template #body="{ data }">
            <div class="flex items-center gap-3 py-1">
              <div class="w-8 h-8 rounded-full bg-apricot-100 text-apricot-800 font-bold text-xs flex items-center justify-center shrink-0 border border-apricot-200 shadow-2xs">
                {{ getInitials(data.first_name, data.last_name) }}
              </div>
              <div class="flex flex-col min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span
                    class="text-xs font-semibold text-blueberry-900 hover:text-apricot-600 hover:underline cursor-pointer truncate"
                    @click="emit('review', data)"
                  >
                    {{ data.full_name || `${data.first_name} ${data.last_name}` }}
                  </span>
                  <!-- Embedded Code Badge -->
                  <span
                    v-if="data.applicant_code"
                    class="font-mono text-[10px] text-apricot-700 bg-apricot-50 border border-apricot-200/80 px-1.5 py-0.2 rounded font-semibold tracking-tight"
                  >
                    {{ data.applicant_code }}
                  </span>
                </div>
                <span class="text-[11px] text-blueberry-400 truncate">{{ data.email }}</span>
                <span v-if="data.mobile || data.phone" class="text-[10px] text-blueberry-500 font-mono">
                  {{ data.mobile || data.phone }}
                </span>
              </div>
            </div>
          </template>
        </Column>

        <!-- Applied Position -->
        <Column header="Position / Trade" header-style="min-width: 140px;">
          <template #body="{ data }">
            <div class="flex flex-col">
              <span class="text-xs font-medium text-blueberry-800">
                {{ data.applied_position || data.trade_or_occupation || 'General Applicant' }}
              </span>
              <span v-if="data.skill_category" class="text-[10px] text-blueberry-400 capitalize">
                {{ data.skill_category }}
              </span>
            </div>
          </template>
        </Column>

        <!-- Address -->
        <Column header="Location" header-style="min-width: 180px;">
          <template #body="{ data }">
            <div class="flex flex-col max-w-[220px] text-xs text-blueberry-600">
              <span class="truncate">{{ data.current_address || data.permanent_address || '—' }}</span>
              <span class="text-[11px] text-blueberry-400 truncate">{{ [data.city, data.province].filter(Boolean).join(', ') }}</span>
            </div>
          </template>
        </Column>

        <!-- Registered Date -->
        <Column header="Registered" header-style="width: 110px;">
          <template #body="{ data }">
            <span class="text-xs text-blueberry-500 font-mono whitespace-nowrap">
              {{ formatDate(data.created_at || data.registered_at) }}
            </span>
          </template>
        </Column>

        <!-- Status Pill -->
        <Column header="Status" header-style="width: 120px;">
          <template #body="{ data }">
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
              <span class="w-1.5 h-1.5 rounded-full bg-amber-500" />
              {{ data.status === 'self_registered' ? 'Self-Registered' : data.status }}
            </span>
          </template>
        </Column>

        <!-- 3-Dot Actions Column -->
        <Column header-style="width: 48px; text-align: center" body-style="width: 48px; text-align: center">
          <template #body="{ data }">
            <div class="flex items-center justify-center" @click.stop>
              <Button
                icon="pi pi-ellipsis-v"
                text
                rounded
                size="small"
                class="!p-1.5 !w-7 !h-7 !text-blueberry-500 hover:!text-blueberry-800 hover:!bg-appleCore-100"
                v-tooltip.top="'Actions'"
                @click="toggleMenu($event, data)"
              />
              <Menu
                :ref="(el: any) => (menuRefs[data.id] = el)"
                :model="menuItems"
                :popup="true"
                :append-to="'body'"
              />
            </div>
          </template>
        </Column>
      </DataTable>

      <!-- Exact AppPagination Component -->
      <AppPagination
        v-if="props.pagination && props.pagination.total > 0"
        :pagination="props.pagination"
        @page-change="(page) => emit('page-change', page)"
        @limit-change="(limit) => emit('limit-change', limit)"
      />
    </div>
  </AppCard>
</template>