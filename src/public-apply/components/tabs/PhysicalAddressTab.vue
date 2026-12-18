<!-- src/public-apply/components/tabs/PhysicalAddressTab.vue -->
<script setup lang="ts">
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import { ref, watch } from 'vue'
import { useToast } from 'primevue/usetoast'
import InputNumber from 'primevue/inputnumber'
import Select from 'primevue/select'
import Button from 'primevue/button'

import AddressSelector from '@/features/applicants/components/AddressSelector.vue'
import type { PhysicalAddressFormValues } from '@/features/applicants/schemas/applicant.schema'

const props = defineProps<{
  initialValues?: Partial<PhysicalAddressFormValues> & {
    currentAddress?: any
    permanentAddress?: any
    sameAsCurrent?: boolean
  }
}>()

const emit = defineEmits<{
  (e: 'next', values: PhysicalAddressFormValues): void
  (e: 'back'): void
  (e: 'validate', values: PhysicalAddressFormValues | null): void
}>()

const toast = useToast()

// ─── Zod Validation Schema Matching Backend Rules ─────────────────────────────
const physicalAddressValidationSchema = z.object({
  height_cm: z
    .number({ invalid_type_error: 'Height (cm) is required' })
    .min(50, 'Minimum height is 50 cm')
    .max(250, 'Maximum height is 250 cm'),
  weight_kg: z
    .number({ invalid_type_error: 'Weight (kg) is required' })
    .min(20, 'Minimum weight is 20 kg')
    .max(250, 'Maximum weight is 250 kg'),
  dominant_hand: z.enum(['left', 'right', 'both'], {
    errorMap: () => ({ message: 'Dominant hand is required' }),
  }),
  blood_type: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], {
    errorMap: () => ({ message: 'Blood type is required' }),
  }),
  current_address: z.string().trim().min(1, 'Current address is required').max(255),
  permanent_address: z.string().nullable().optional(),
  city: z.string().trim().min(1, 'City / Municipality is required').max(100),
  province: z.string().trim().min(1, 'Province is required').max(100),
  postal_code: z.string().trim().min(1, 'Postal code is required').max(20),
})

const currentAddress = ref({
  country: props.initialValues?.currentAddress?.country ?? 'Philippines',
  region: props.initialValues?.currentAddress?.region ?? null,
  province: props.initialValues?.currentAddress?.province ?? props.initialValues?.province ?? null,
  city: props.initialValues?.currentAddress?.city ?? props.initialValues?.city ?? null,
  barangay: props.initialValues?.currentAddress?.barangay ?? null,
  street: props.initialValues?.currentAddress?.street ?? '',
  postal_code: props.initialValues?.currentAddress?.postal_code ?? props.initialValues?.postal_code ?? '',
  full_address: props.initialValues?.currentAddress?.full_address ?? props.initialValues?.current_address ?? '',
})

const sameAsCurrent = ref(props.initialValues?.sameAsCurrent ?? false)

const permanentAddress = ref({
  country: props.initialValues?.permanentAddress?.country ?? 'Philippines',
  region: props.initialValues?.permanentAddress?.region ?? null,
  province: props.initialValues?.permanentAddress?.province ?? null,
  city: props.initialValues?.permanentAddress?.city ?? null,
  barangay: props.initialValues?.permanentAddress?.barangay ?? null,
  street: props.initialValues?.permanentAddress?.street ?? '',
  postal_code: props.initialValues?.permanentAddress?.postal_code ?? '',
  full_address: props.initialValues?.permanentAddress?.full_address ?? props.initialValues?.permanent_address ?? '',
})

const { handleSubmit, defineField, errors, values, validate, setFieldValue } =
  useForm<PhysicalAddressFormValues>({
    validationSchema: toTypedSchema(physicalAddressValidationSchema),
    initialValues: {
      height_cm: props.initialValues?.height_cm ?? null,
      weight_kg: props.initialValues?.weight_kg ?? null,
      dominant_hand: (props.initialValues?.dominant_hand as any) ?? null,
      blood_type: props.initialValues?.blood_type ?? null,
      current_address: currentAddress.value.full_address || (props.initialValues?.current_address ?? ''),
      permanent_address: permanentAddress.value.full_address || (props.initialValues?.permanent_address ?? ''),
      city: currentAddress.value.city || (props.initialValues?.city ?? ''),
      province: currentAddress.value.province || (props.initialValues?.province ?? ''),
      postal_code: currentAddress.value.postal_code || (props.initialValues?.postal_code ?? ''),
    },
  })

const [height_cm] = defineField('height_cm')
const [weight_kg] = defineField('weight_kg')
const [dominant_hand] = defineField('dominant_hand')
const [blood_type] = defineField('blood_type')

watch(
  currentAddress,
  (val) => {
    if (val.full_address) setFieldValue('current_address', val.full_address)
    if (val.city) setFieldValue('city', val.city)
    if (val.province) setFieldValue('province', val.province)
    if (val.postal_code) setFieldValue('postal_code', val.postal_code)
    if (sameAsCurrent.value) permanentAddress.value = { ...val }
  },
  { deep: true }
)

watch(
  permanentAddress,
  (val) => {
    if (val.full_address) setFieldValue('permanent_address', val.full_address)
  },
  { deep: true }
)

watch(sameAsCurrent, (isSame) => {
  if (isSame) {
    permanentAddress.value = { ...currentAddress.value }
    setFieldValue('permanent_address', currentAddress.value.full_address)
  }
})

const handOptions = [
  { label: 'Right Hand', value: 'right' },
  { label: 'Left Hand', value: 'left' },
  { label: 'Both / Ambidextrous', value: 'both' },
]

const bloodTypeOptions = [
  { label: 'A+', value: 'A+' },
  { label: 'A-', value: 'A-' },
  { label: 'B+', value: 'B+' },
  { label: 'B-', value: 'B-' },
  { label: 'AB+', value: 'AB+' },
  { label: 'AB-', value: 'AB-' },
  { label: 'O+', value: 'O+' },
  { label: 'O-', value: 'O-' },
]

const getFullFormPayload = (formValues: PhysicalAddressFormValues) => ({
  ...formValues,
  current_address: currentAddress.value.full_address || formValues.current_address,
  permanent_address: sameAsCurrent.value
    ? currentAddress.value.full_address || formValues.current_address
    : permanentAddress.value.full_address || formValues.permanent_address,
  city: currentAddress.value.city || formValues.city,
  province: currentAddress.value.province || formValues.province,
  postal_code: currentAddress.value.postal_code || formValues.postal_code,
  currentAddress: currentAddress.value,
  permanentAddress: permanentAddress.value,
  sameAsCurrent: sameAsCurrent.value,
})

watch(
  [values, currentAddress, permanentAddress, sameAsCurrent],
  async () => {
    const result = await validate()
    emit('validate', result.valid ? (getFullFormPayload(values as PhysicalAddressFormValues) as any) : null)
  },
  { deep: true }
)

const onInvalid = ({ errors }: any) => {
  let detail = 'Please complete all required fields.'

  if (errors.height_cm || errors.weight_kg || errors.dominant_hand || errors.blood_type) {
    detail = 'Please fill in all physical measurement details (Height, Weight, Hand, Blood Type).'
  } else if (errors.current_address || errors.city || errors.province || errors.postal_code) {
    detail = 'Please complete your Current Address details including Province, City, and Postal Code.'
  }

  toast.add({
    severity: 'error',
    summary: 'Missing Physical & Address Details',
    detail,
    life: 5000,
  })
}

const onSubmit = handleSubmit((formValues) => {
  if (!currentAddress.value.city || !currentAddress.value.province || !currentAddress.value.postal_code) {
    toast.add({
      severity: 'error',
      summary: 'Incomplete Address',
      detail: 'Please select Province, City/Municipality, and Postal Code.',
      life: 5000,
    })
    return
  }

  emit('next', getFullFormPayload(formValues) as any)
}, onInvalid)
</script>

<template>
  <form class="flex flex-col gap-6" @submit.prevent="onSubmit">
    <!-- ─── 1. Physical Information ──────────────────────── -->
    <section class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-heart text-apricot-500" />
        Physical Information (Required for AIS)
      </h3>
      <p class="text-[11px] sm:text-xs text-blueberry-400 mb-4">
        Vital physical metrics used by Japanese supervising organizations for trade test fitting.
      </p>

      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <!-- Height -->
        <div class="flex flex-col gap-1">
          <label class="text-xs sm:text-sm font-semibold text-blueberry-700">
            Height (cm) <span class="text-red-500 font-bold">*</span>
          </label>
          <InputNumber
            v-model="height_cm"
            :min="50"
            :max="250"
            placeholder="170"
            suffix=" cm"
            fluid
            class="w-full"
            input-class="w-full text-xs sm:text-sm !py-2"
            :invalid="!!errors.height_cm"
          />
          <small v-if="errors.height_cm" class="text-red-500 text-[11px] font-semibold">
            {{ errors.height_cm }}
          </small>
        </div>

        <!-- Weight -->
        <div class="flex flex-col gap-1">
          <label class="text-xs sm:text-sm font-semibold text-blueberry-700">
            Weight (kg) <span class="text-red-500 font-bold">*</span>
          </label>
          <InputNumber
            v-model="weight_kg"
            :min="20"
            :max="250"
            placeholder="65"
            suffix=" kg"
            fluid
            class="w-full"
            input-class="w-full text-xs sm:text-sm !py-2"
            :invalid="!!errors.weight_kg"
          />
          <small v-if="errors.weight_kg" class="text-red-500 text-[11px] font-semibold">
            {{ errors.weight_kg }}
          </small>
        </div>

        <!-- Dominant Hand -->
        <div class="flex flex-col gap-1">
          <label class="text-xs sm:text-sm font-semibold text-blueberry-700">
            Dominant Hand <span class="text-red-500 font-bold">*</span>
          </label>
          <Select
            v-model="dominant_hand"
            :options="handOptions"
            option-label="label"
            option-value="value"
            placeholder="Select hand"
            class="w-full text-xs sm:text-sm"
            :invalid="!!errors.dominant_hand"
          />
          <small v-if="errors.dominant_hand" class="text-red-500 text-[11px] font-semibold">
            {{ errors.dominant_hand }}
          </small>
        </div>

        <!-- Blood Type -->
        <div class="flex flex-col gap-1">
          <label class="text-xs sm:text-sm font-semibold text-blueberry-700">
            Blood Type <span class="text-red-500 font-bold">*</span>
          </label>
          <Select
            v-model="blood_type"
            :options="bloodTypeOptions"
            option-label="label"
            option-value="value"
            placeholder="Select blood type"
            class="w-full text-xs sm:text-sm"
            :invalid="!!errors.blood_type"
          />
          <small v-if="errors.blood_type" class="text-red-500 text-[11px] font-semibold">
            {{ errors.blood_type }}
          </small>
        </div>
      </div>
    </section>

    <!-- ─── 2. Current Address ───────────────────────────── -->
    <section
      class="bg-white rounded-2xl border p-4 sm:p-6 shadow-sm transition-all"
      :class="errors.current_address || errors.city || errors.province || errors.postal_code ? 'border-red-300 bg-red-50/10' : 'border-appleCore-100'"
    >
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 flex items-center gap-2">
          <i class="pi pi-map-marker text-apricot-500" />
          Current Address <span class="text-red-500 font-bold">*</span>
        </h3>
        <span class="text-[10px] text-blueberry-500 uppercase font-semibold tracking-wider">
          Required for Deployment
        </span>
      </div>

      <AddressSelector v-model="currentAddress" />

      <div v-if="errors.current_address || errors.city || errors.province || errors.postal_code" class="mt-2 text-red-500 text-xs font-semibold flex items-center gap-1.5">
        <i class="pi pi-exclamation-circle text-xs" />
        <span>Please fill in complete address details (Street, Barangay, City, Province, and Postal Code).</span>
      </div>
    </section>

    <!-- ─── 3. Same as Current Checkbox ──────────────────── -->
    <label class="flex items-center gap-2.5 px-2 sm:px-4 cursor-pointer select-none">
      <input
        v-model="sameAsCurrent"
        type="checkbox"
        class="w-4 h-4 rounded text-apricot-500 focus:ring-apricot-300 accent-apricot-500 cursor-pointer"
      />
      <span class="text-xs sm:text-sm font-medium text-blueberry-800">
        Permanent address is the same as current address
      </span>
    </label>

    <!-- ─── 4. Permanent Address ─────────────────────────── -->
    <section v-if="!sameAsCurrent" class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 mb-4 flex items-center gap-2">
        <i class="pi pi-home text-apricot-500" />
        Permanent Address <span class="text-blueberry-400 text-xs font-normal">(Optional if same)</span>
      </h3>
      <AddressSelector v-model="permanentAddress" />
    </section>

    <!-- ─── 5. Navigation ────────────────────────────────── -->
    <div class="flex items-center justify-between gap-3 pt-2">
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
        class="!bg-apricot-500 hover:!bg-apricot-600 !border-apricot-500 !text-white"
      />
    </div>
  </form>
</template>