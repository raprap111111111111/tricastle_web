<!-- src/features/applicants/components/visa/VisaExportDialog.vue -->
<script setup lang="ts">
import { ref, watch } from 'vue'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import DatePicker from 'primevue/datepicker'
import type { VisaGeneratePayload } from '@features/visa/api/visa.api'

const props = defineProps<{
  visible: boolean
  isExporting: boolean
  applicantCount: number
  initialPort?: string | null
  initialArrivalDate?: string | null
}>()

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void
  (e: 'close'): void
  (e: 'submit', payload: VisaGeneratePayload): void
}>()

const portOfEntry = ref<string>('Narita')
const arrivalDate = ref<Date | null>(null)

// Sync values when dialog opens
watch(
  () => props.visible,
  (isOpen) => {
    if (isOpen) {
      portOfEntry.value = props.initialPort || 'Narita'
      if (props.initialArrivalDate) {
        const parsed = new Date(props.initialArrivalDate)
        arrivalDate.value = isNaN(parsed.getTime()) ? null : parsed
      } else {
        arrivalDate.value = null
      }
    }
  },
  { immediate: true },
)

function handleSubmit(): void {
  let formattedDate: string | null = null
  if (arrivalDate.value instanceof Date && !isNaN(arrivalDate.value.getTime())) {
    const y = arrivalDate.value.getFullYear()
    const m = String(arrivalDate.value.getMonth() + 1).padStart(2, '0')
    const d = String(arrivalDate.value.getDate()).padStart(2, '0')
    formattedDate = `${y}-${m}-${d}`
  }

  emit('submit', {
    port_of_entry: portOfEntry.value.trim() || 'Narita',
    arrival_date: formattedDate,
  })
}

function handleClose(): void {
  emit('update:visible', false)
  emit('close')
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    :draggable="false"
    class="!w-full !max-w-[480px] !rounded-2xl"
    :closable="!isExporting"
    @update:visible="emit('update:visible', $event)"
  >
    <template #header>
      <div class="flex items-center gap-2.5">
        <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
          <i class="pi pi-file-word text-xl" />
        </div>
        <div>
          <h2 class="text-base font-bold text-blueberry-900 leading-tight">
            Generate Japan Visa Application
          </h2>
          <p class="text-xs text-blueberry-500">
            Export official Word (.docx) document
          </p>
        </div>
      </div>
    </template>

    <div class="py-2 flex flex-col gap-3.5">
      <!-- Info Banner -->
      <div class="flex items-start gap-2.5 p-3 bg-blue-50/80 border border-blue-200/80 rounded-xl text-xs text-blue-900">
        <i class="pi pi-info-circle text-blue-600 text-base mt-0.5 shrink-0" />
        <div>
          Generating form for <strong>{{ applicantCount }}</strong> applicant(s).
          <p class="text-[11px] text-blue-700 mt-0.5">
            Applicant details, passport information, and checkboxes are filled automatically.
          </p>
        </div>
      </div>

      <!-- Flight & Entry Details Form -->
      <div class="bg-slate-50/70 border border-slate-200/80 rounded-xl p-3.5 flex flex-col gap-3">
        <span class="text-xs font-bold text-slate-700 uppercase tracking-wide">
          Flight &amp; Entry Details
        </span>

        <!-- Port of Entry -->
        <div class="flex flex-col gap-1">
          <label class="text-xs font-semibold text-slate-600">Port of Entry into Japan</label>
          <InputText
            v-model="portOfEntry"
            placeholder="e.g. Narita, Haneda, Kansai"
            class="!text-xs !py-2 !rounded-lg"
            :disabled="isExporting"
          />
        </div>

        <!-- Date of Arrival -->
        <div class="flex flex-col gap-1">
          <label class="text-xs font-semibold text-slate-600">
            Date of Arrival in Japan <span class="text-slate-400 font-normal">(Optional)</span>
          </label>
          <DatePicker
            v-model="arrivalDate"
            date-format="yy-mm-dd"
            placeholder="YYYY-MM-DD"
            show-icon
            class="!text-xs w-full"
            input-class="!text-xs !py-2 !rounded-lg"
            :disabled="isExporting"
          />
        </div>
      </div>
    </div>

    <template #footer>
      <div class="flex items-center justify-end gap-2 pt-2 border-t border-appleCore-100 w-full">
        <Button
          label="Cancel"
          text
          size="small"
          class="!text-slate-600 !text-xs"
          :disabled="isExporting"
          @click="handleClose"
        />
        <Button
          :label="applicantCount > 1 ? `Download All ${applicantCount} Forms (.zip)` : 'Download Visa Form (.docx)'"
          :icon="isExporting ? 'pi pi-spin pi-spinner' : 'pi pi-download'"
          :loading="isExporting"
          size="small"
          class="!bg-emerald-600 hover:!bg-emerald-700 !border-emerald-600 !text-white !font-bold !text-xs !rounded-xl !px-4 !py-2.5"
          @click="handleSubmit"
        />
      </div>
    </template>
  </Dialog>
</template>