<!-- src/features/applicants/components/visa/VisaExportDialog.vue -->
<script setup lang="ts">
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'

const props = defineProps<{
  visible: boolean
  isExporting: boolean
  applicantCount: number
}>()

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void
  (e: 'close'): void
  (e: 'submit'): void
}>()

function handleSubmit(): void {
  emit('submit')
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

    <div class="py-3 flex flex-col gap-3">
      <div class="flex items-start gap-2.5 p-3.5 bg-blue-50/80 border border-blue-200/80 rounded-xl text-xs text-blue-900">
        <i class="pi pi-check-circle text-blue-600 text-base mt-0.5 shrink-0" />
        <div>
          Ready to generate official Japan visa forms for <strong>{{ applicantCount }}</strong> selected applicant(s).
          <p class="text-[11px] text-blue-700 mt-1">
            All names, passport numbers, birth dates, issuing offices, and checkboxes will be automatically filled from the database.
          </p>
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