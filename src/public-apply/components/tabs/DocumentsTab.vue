<!-- src/public-apply/components/tabs/DocumentsTab.vue -->
<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, toRaw } from 'vue'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'

const props = defineProps<{
  initialValues?: Record<string, any>
}>()

const emit = defineEmits<{
  (e: 'next', values: Record<string, any>): void
  (e: 'back'): void
  (e: 'validate', values: Record<string, any> | null): void
}>()

const toast = useToast()

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD')
  .nullable()
  .optional()
  .or(z.literal(''))

const documentsValidationSchema = z.object({
  id_photo: z.any().refine((val) => {
    if (!val) return false
    const raw = toRaw(val)
    if (raw instanceof File || raw instanceof Blob) return true
    if (typeof raw === 'string' && raw.length > 0) return true
    return false
  }, '2x2 ID Photo is required'),
  biodata_file: z.any().nullable().optional(),
  passport_number: z.string().max(50).nullable().optional().or(z.literal('')),
  passport_issue_date: dateString,
  passport_expiry: dateString,
  sss_number: z.string().max(50).nullable().optional().or(z.literal('')),
  tin_number: z.string().max(50).nullable().optional().or(z.literal('')),
  philhealth_number: z.string().max(50).nullable().optional().or(z.literal('')),
  pagibig_number: z.string().max(50).nullable().optional().or(z.literal('')),
})

const { handleSubmit, values, setFieldValue, errors } = useForm({
  validationSchema: toTypedSchema(documentsValidationSchema),
  initialValues: {
    id_photo: props.initialValues?.id_photo ?? props.initialValues?.id_photo_file ?? null,
    biodata_file: props.initialValues?.biodata_file ?? null,
    passport_number: props.initialValues?.passport_number ?? '',
    passport_issue_date: props.initialValues?.passport_issue_date ?? '',
    passport_expiry: props.initialValues?.passport_expiry ?? '',
    sss_number: props.initialValues?.sss_number ?? '',
    tin_number: props.initialValues?.tin_number ?? '',
    philhealth_number: props.initialValues?.philhealth_number ?? '',
    pagibig_number: props.initialValues?.pagibig_number ?? '',
  },
})

// ─── Photo Preview Logic ──────────────────────────────────────
const photoFileInput = ref<HTMLInputElement | null>(null)
const biodataFileInput = ref<HTMLInputElement | null>(null)
const photoPreview = ref<string | null>(null)
const photoFileName = ref<string>('')
const isCompressing = ref(false)

function updatePreview(fileOrUrl: any) {
  if (photoPreview.value && photoPreview.value.startsWith('blob:')) {
    URL.revokeObjectURL(photoPreview.value)
  }

  const raw = toRaw(fileOrUrl)
  if (raw instanceof File || raw instanceof Blob) {
    photoPreview.value = URL.createObjectURL(raw)
    photoFileName.value = (raw as File).name || '2x2_photo.jpg'
  } else if (typeof raw === 'string' && raw.length > 0) {
    photoPreview.value = raw
    photoFileName.value = '2x2_photo.jpg'
  } else {
    photoPreview.value = null
    photoFileName.value = ''
  }
}

onMounted(() => {
  if (values.id_photo) {
    updatePreview(values.id_photo)
  }
})

onUnmounted(() => {
  if (photoPreview.value && photoPreview.value.startsWith('blob:')) {
    URL.revokeObjectURL(photoPreview.value)
  }
})

/**
 * Client-side 2x2 Photo Compressor & Optimizer
 * Scales down large camera shots to max 1200x1200px JPEG (~150KB - 300KB)
 * to strictly prevent PHP UPLOAD_ERR_INI_SIZE errors.
 */
function compressPhoto(file: File, maxWidth = 1200, maxHeight = 1200, quality = 0.85): Promise<File> {
  return new Promise((resolve) => {
    if (!file.type.startsWith('image/')) {
      resolve(file)
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        let width = img.width
        let height = img.height

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width)
            width = maxWidth
          } else {
            width = Math.round((width * maxHeight) / height)
            height = maxHeight
          }
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height

        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(file)
          return
        }

        // Fill white background for PNG transparency
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, width, height)
        ctx.drawImage(img, 0, 0, width, height)

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file)
              return
            }
            const cleanFileName = file.name.replace(/\.[^/.]+$/, '') + '.jpg'
            const optimizedFile = new File([blob], cleanFileName, {
              type: 'image/jpeg',
              lastModified: Date.now(),
            })
            resolve(optimizedFile)
          },
          'image/jpeg',
          quality,
        )
      }
      img.onerror = () => resolve(file)
      img.src = e.target?.result as string
    }
    reader.onerror = () => resolve(file)
    reader.readAsDataURL(file)
  })
}

async function onPhotoChange(event: Event) {
  const target = event.target as HTMLInputElement
  const rawFile = target.files?.[0]
  if (!rawFile) return

  if (!rawFile.type.startsWith('image/')) {
    toast.add({
      severity: 'error',
      summary: 'Invalid File',
      detail: 'Please upload an image file (JPG, PNG, WebP).',
      life: 4000,
    })
    return
  }

  isCompressing.value = true
  try {
    // Automatically optimize to prevent PHP upload limit failures
    const optimizedFile = await compressPhoto(rawFile)
    setFieldValue('id_photo', optimizedFile)
    updatePreview(optimizedFile)
  } catch {
    setFieldValue('id_photo', rawFile)
    updatePreview(rawFile)
  } finally {
    isCompressing.value = false
  }
}

function onRemovePhoto() {
  setFieldValue('id_photo', null)
  updatePreview(null)
  if (photoFileInput.value) {
    photoFileInput.value.value = ''
  }
}

function onBiodataChange(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    setFieldValue('biodata_file', file)
  }
}

watch(
  values,
  (v) => {
    emit('validate', v)
  },
  { deep: true, immediate: true },
)

const onInvalid = ({ errors }: any) => {
  toast.add({
    severity: 'error',
    summary: 'Missing Required Documents',
    detail: errors.id_photo ? 'Please upload your 2x2 ID Photo.' : 'Please check required fields.',
    life: 5000,
  })
}

const onNext = handleSubmit((data) => {
  emit('next', data)
}, onInvalid)
</script>

<template>
  <form class="flex flex-col gap-6" @submit.prevent="onNext">
    <!-- Section: File Uploads -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm space-y-4">
      <div class="flex items-center gap-2 border-b border-appleCore-100 pb-3">
        <i class="pi pi-upload text-apricot-500 text-lg" />
        <div>
          <h3 class="text-sm sm:text-base font-serif font-bold text-blueberry-900">
            Document Attachments (Required)
          </h3>
          <p class="text-xs text-blueberry-400">
            Your 2x2 ID photo will be stamped onto your official Applicant Information Sheet (AIS).
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <!-- 2x2 ID Photo Upload Card -->
        <div
          class="p-4 rounded-xl border-2 transition-all flex flex-col justify-between"
          :class="errors.id_photo ? 'border-red-300 bg-red-50/40' : 'border-appleCore-200 bg-appleCore-50/50'"
        >
          <div class="flex items-center justify-between mb-3">
            <span class="text-xs font-bold text-blueberry-900 uppercase tracking-wide">
              2×2 ID Photo (White Background) <span class="text-red-500 font-bold">*</span>
            </span>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-apricot-100 text-apricot-800 uppercase">
              Required
            </span>
          </div>

          <div class="flex items-center gap-4">
            <!-- Thumbnail Preview -->
            <div
              class="w-24 h-24 rounded-lg border border-appleCore-200 bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-sm relative"
            >
              <img
                v-if="photoPreview"
                :src="photoPreview"
                alt="2x2 Preview"
                class="w-full h-full object-cover"
              />
              <div v-else class="text-center p-2 text-blueberry-300">
                <i class="pi pi-user text-2xl" />
                <span class="text-[10px] block mt-1">No Photo</span>
              </div>
              <div
                v-if="isCompressing"
                class="absolute inset-0 bg-white/80 flex items-center justify-center text-xs text-apricot-600 font-semibold"
              >
                <i class="pi pi-spin pi-spinner mr-1" />
              </div>
            </div>

            <!-- Upload Controls -->
            <div class="flex-1 space-y-2">
              <input
                ref="photoFileInput"
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                class="hidden"
                @change="onPhotoChange"
              />

              <div v-if="photoPreview" class="space-y-1">
                <p class="text-xs font-semibold text-blueberry-800 truncate max-w-[180px]">
                  {{ photoFileName }}
                </p>
                <p class="text-[11px] text-green-600 font-medium flex items-center gap-1">
                  <i class="pi pi-check-circle" /> Ready for submission
                </p>
                <div class="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    class="text-xs font-semibold text-apricot-600 hover:underline"
                    @click="photoFileInput?.click()"
                  >
                    Change photo
                  </button>
                  <span class="text-blueberry-300">•</span>
                  <button
                    type="button"
                    class="text-xs font-semibold text-red-500 hover:underline"
                    @click="onRemovePhoto"
                  >
                    Remove
                  </button>
                </div>
              </div>

              <div v-else>
                <Button
                  type="button"
                  label="Choose Photo"
                  icon="pi pi-image"
                  size="small"
                  class="!bg-apricot-500 !border-apricot-500 !text-white text-xs font-semibold"
                  @click="photoFileInput?.click()"
                />
                <p class="text-[10px] text-blueberry-400 mt-1">JPG, PNG up to 5MB</p>
              </div>
            </div>
          </div>

          <small v-if="errors.id_photo" class="text-red-500 text-[11px] font-semibold mt-2 block">
            {{ errors.id_photo }}
          </small>
        </div>

        <!-- Resume / Biodata File (Optional) -->
        <div class="p-4 rounded-xl border border-appleCore-200 bg-appleCore-50/50 flex flex-col justify-between">
          <div class="flex items-center justify-between mb-3">
            <span class="text-xs font-bold text-blueberry-900 uppercase tracking-wide">
              Resume / Biodata <span class="text-blueberry-400 text-[10px] lowercase">(optional)</span>
            </span>
          </div>

          <div class="space-y-3">
            <input
              ref="biodataFileInput"
              type="file"
              accept=".pdf,.doc,.docx,image/*"
              class="hidden"
              @change="onBiodataChange"
            />
            <div class="flex items-center gap-3">
              <Button
                type="button"
                label="Choose File"
                icon="pi pi-file"
                severity="secondary"
                outlined
                size="small"
                class="text-xs"
                @click="biodataFileInput?.click()"
              />
              <span class="text-xs text-blueberry-500 truncate max-w-[160px]">
                {{ (values.biodata_file as any)?.name ?? 'No file chosen' }}
              </span>
            </div>
            <p class="text-[10px] text-blueberry-400">PDF, DOCX, or Image (Max 10MB)</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Section: Passport & IDs -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm space-y-4">
      <div class="flex items-center gap-2 border-b border-appleCore-100 pb-3">
        <i class="pi pi-id-card text-apricot-500 text-lg" />
        <h3 class="text-sm sm:text-base font-serif font-bold text-blueberry-900">
          Passport &amp; Identification Numbers
        </h3>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <!-- Passport Number -->
        <div class="sm:col-span-2">
          <label class="block text-xs font-medium text-blueberry-700 mb-1">Passport Number</label>
          <InputText
            :model-value="values.passport_number ?? ''"
            placeholder="e.g. P1234567A"
            class="w-full text-xs sm:text-sm font-mono"
            @update:model-value="(v) => setFieldValue('passport_number', v || '')"
          />
        </div>

        <!-- Issue Date -->
        <div>
          <label class="block text-xs font-medium text-blueberry-700 mb-1">Passport Issue Date</label>
          <InputText
            type="date"
            :model-value="values.passport_issue_date ?? ''"
            class="w-full text-xs sm:text-sm font-mono"
            @update:model-value="(v) => setFieldValue('passport_issue_date', v || '')"
          />
        </div>

        <!-- Expiry Date -->
        <div>
          <label class="block text-xs font-medium text-blueberry-700 mb-1">Passport Expiry Date</label>
          <InputText
            type="date"
            :model-value="values.passport_expiry ?? ''"
            class="w-full text-xs sm:text-sm font-mono"
            @update:model-value="(v) => setFieldValue('passport_expiry', v || '')"
          />
        </div>

        <!-- SSS -->
        <div>
          <label class="block text-xs font-medium text-blueberry-700 mb-1">SSS Number</label>
          <InputText
            :model-value="values.sss_number ?? ''"
            placeholder="e.g. 12-3456789-0"
            class="w-full text-xs sm:text-sm font-mono"
            @update:model-value="(v) => setFieldValue('sss_number', v || '')"
          />
        </div>

        <!-- TIN -->
        <div>
          <label class="block text-xs font-medium text-blueberry-700 mb-1">TIN Number</label>
          <InputText
            :model-value="values.tin_number ?? ''"
            placeholder="e.g. 123-456-789-000"
            class="w-full text-xs sm:text-sm font-mono"
            @update:model-value="(v) => setFieldValue('tin_number', v || '')"
          />
        </div>

        <!-- PhilHealth -->
        <div>
          <label class="block text-xs font-medium text-blueberry-700 mb-1">PhilHealth Number</label>
          <InputText
            :model-value="values.philhealth_number ?? ''"
            placeholder="e.g. 12-345678901-2"
            class="w-full text-xs sm:text-sm font-mono"
            @update:model-value="(v) => setFieldValue('philhealth_number', v || '')"
          />
        </div>

        <!-- Pag-IBIG -->
        <div>
          <label class="block text-xs font-medium text-blueberry-700 mb-1">Pag-IBIG (HDMF) Number</label>
          <InputText
            :model-value="values.pagibig_number ?? ''"
            placeholder="e.g. 1234-5678-9012"
            class="w-full text-xs sm:text-sm font-mono"
            @update:model-value="(v) => setFieldValue('pagibig_number', v || '')"
          />
        </div>
      </div>
    </div>

    <!-- Actions -->
    <div class="flex items-center justify-between pt-2">
      <Button
        type="button"
        label="Back"
        icon="pi pi-arrow-left"
        severity="secondary"
        outlined
        size="small"
        @click="emit('back')"
      />
      <Button
        type="submit"
        label="Next"
        icon="pi pi-arrow-right"
        icon-pos="right"
        size="small"
        class="!bg-apricot-500 hover:!bg-apricot-600 !border-apricot-500 !text-white font-bold"
      />
    </div>
  </form>
</template>