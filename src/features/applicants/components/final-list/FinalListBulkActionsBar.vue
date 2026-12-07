<!-- src/features/applicants/components/final-list/FinalListBulkActionsBar.vue -->
<script setup lang="ts">
import Button from 'primevue/button'

defineProps<{
  selectedCount: number
  deployableCount: number
  nonDeployableCount: number
  submitting?: boolean
}>()

defineEmits<{
  (e: 'clear'): void
  (e: 'deploy'): void
  (e: 'assign-group'): void
  (e: 'export-visa'): void
  (e: 'export-pdos'): void
  (e: 'export-insurance'): void
}>()
</script>

<template>
  <div
    v-if="selectedCount > 0"
    class="flex items-center justify-between gap-4 px-4 py-2.5 bg-emerald-50 border border-emerald-200 rounded-xl shadow-xs transition-all overflow-x-auto"
  >
    <!-- Left: Selected Count & Status -->
    <div class="flex items-center gap-3 shrink-0">
      <div class="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
        <i class="pi pi-check text-xs font-bold" />
      </div>

      <div class="flex flex-col justify-center">
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold text-emerald-950 whitespace-nowrap">
            {{ selectedCount }} applicant{{ selectedCount === 1 ? '' : 's' }} selected
          </span>
          <span class="text-emerald-300">|</span>
          <button
            type="button"
            class="text-[11px] font-semibold text-emerald-700 hover:text-emerald-950 hover:underline cursor-pointer whitespace-nowrap transition"
            @click="$emit('clear')"
          >
            Clear selection
          </button>
        </div>
        <p class="text-[11px] text-emerald-700 whitespace-nowrap leading-tight">
          <span class="font-semibold text-emerald-800">{{ deployableCount }}</span> ready to deploy
          <span v-if="nonDeployableCount > 0" class="text-emerald-600">
            · {{ nonDeployableCount }} not deployable
          </span>
        </p>
      </div>
    </div>

    <!-- Right: Actions Toolbar (Single Row) -->
    <div class="flex items-center gap-1.5 shrink-0">
      <!-- 🏷️ Assign Group -->
      <Button
        label="Assign Group"
        size="small"
        severity="secondary"
        outlined
        class="!text-xs !font-semibold !bg-white !border-slate-200 !text-slate-700 hover:!bg-slate-50 !py-1.5 !px-3 !rounded-lg whitespace-nowrap shadow-2xs"
        @click="$emit('assign-group')"
      >
        <template #icon>
          <i class="pi pi-users mr-1.5 text-slate-500 text-xs" />
        </template>
      </Button>

      <!-- 🇯🇵 Generate Visa -->
      <Button
        label="Generate Visa"
        size="small"
        severity="secondary"
        outlined
        class="!text-xs !font-semibold !bg-white !border-rose-200 !text-rose-700 hover:!bg-rose-50 hover:!border-rose-300 !py-1.5 !px-3 !rounded-lg whitespace-nowrap shadow-2xs"
        @click="$emit('export-visa')"
      >
        <template #icon>
          <i class="pi pi-file-word mr-1.5 text-rose-600 text-xs" />
        </template>
      </Button>

      <!-- 🎓 Generate PDOS -->
      <Button
        label="Generate PDOS"
        size="small"
        severity="secondary"
        outlined
        class="!text-xs !font-semibold !bg-white !border-slate-200 !text-slate-700 hover:!bg-slate-50 !py-1.5 !px-3 !rounded-lg whitespace-nowrap shadow-2xs"
        @click="$emit('export-pdos')"
      >
        <template #icon>
          <i class="pi pi-file-word mr-1.5 text-blue-600 text-xs" />
        </template>
      </Button>

      <!-- 🛡️ Export Insurance -->
      <Button
        label="Export Insurance"
        size="small"
        severity="secondary"
        outlined
        class="!text-xs !font-semibold !bg-white !border-slate-200 !text-slate-700 hover:!bg-slate-50 !py-1.5 !px-3 !rounded-lg whitespace-nowrap shadow-2xs"
        @click="$emit('export-insurance')"
      >
        <template #icon>
          <i class="pi pi-shield mr-1.5 text-amber-600 text-xs" />
        </template>
      </Button>

      <!-- 🚀 Deploy Selected -->
      <Button
        v-if="deployableCount > 0"
        :label="`Deploy Selected (${deployableCount})`"
        icon="pi pi-send"
        size="small"
        severity="success"
        class="!text-xs !font-semibold !bg-emerald-600 hover:!bg-emerald-700 !border-emerald-600 text-white !py-1.5 !px-3.5 !rounded-lg whitespace-nowrap shadow-xs ml-1"
        :loading="submitting"
        @click="$emit('deploy')"
      />
    </div>
  </div>
</template>