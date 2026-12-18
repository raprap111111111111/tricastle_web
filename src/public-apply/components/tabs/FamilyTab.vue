<!-- src/features/applicants/components/tabs/FamilyTab.vue -->
<script setup lang="ts">
import { watch } from 'vue'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import { useToast } from 'primevue/usetoast'
import Button from 'primevue/button'
import Select from 'primevue/select'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'

const props = defineProps<{
  initialValues?: Record<string, any>
  civilStatus?: string | null
}>()

const emit = defineEmits<{
  (e: 'next', values: Record<string, any>): void
  (e: 'back'): void
  (e: 'validate', values: Record<string, any> | null): void
}>()

const toast = useToast()

// ─── Zod Schema with Conditional Rules ────────────────────────────────────────
const familyValidationSchema = z
  .object({
    living_situation: z.string().nullable().optional(),
    birth_order: z.number().nullable().optional(),
    siblings_count: z.number().nullable().optional(),
    siblings_description: z.string().nullable().optional(),

    // Parents (Mandatory for AIS Generation & Japanese Embassy)
    father_name: z.string().trim().min(1, "Father's full name is required").max(150),
    father_occupation: z.string().trim().min(1, "Father's occupation is required").max(100),
    father_contact: z.string().nullable().optional(),

    mother_name: z.string().trim().min(1, "Mother's full name is required").max(150),
    mother_occupation: z.string().trim().min(1, "Mother's occupation is required").max(100),
    mother_contact: z.string().nullable().optional(),

    // Spouse
    spouse_name: z.string().nullable().optional(),
    spouse_occupation: z.string().nullable().optional(),
    spouse_contact: z.string().nullable().optional(),
    spouse_salary: z.number().nullable().optional(),
    spouse_salary_unit: z.string().nullable().optional(),

    // Emergency Contact (Mandatory for Deployment)
    emergency_contact_name: z.string().trim().min(1, 'Emergency contact full name is required').max(150),
    emergency_contact_relationship: z.string().trim().min(1, 'Emergency contact relationship is required').max(60),
    emergency_contact_phone: z.string().trim().min(1, 'Emergency contact phone number is required').max(30),
    emergency_contact_address: z.string().nullable().optional(),
  })
  .refine(
    (data) => {
      if (props.civilStatus === 'married' && (!data.spouse_name || !data.spouse_name.trim())) {
        return false
      }
      return true
    },
    { message: "Spouse's full name is required for married applicants", path: ['spouse_name'] },
  )
  .refine(
    (data) => {
      if (props.civilStatus === 'married' && (!data.spouse_occupation || !data.spouse_occupation.trim())) {
        return false
      }
      return true
    },
    { message: "Spouse's occupation is required for married applicants", path: ['spouse_occupation'] },
  )

// ─── Form Setup ───────────────────────────────────────────────────────────────
const { handleSubmit, values, setFieldValue, errors } = useForm({
  validationSchema: toTypedSchema(familyValidationSchema),
  initialValues: {
    living_situation: props.initialValues?.living_situation ?? null,
    birth_order: props.initialValues?.birth_order ?? null,
    siblings_count: props.initialValues?.siblings_count ?? null,
    siblings_description: props.initialValues?.siblings_description ?? null,
    father_name: props.initialValues?.father_name ?? '',
    father_occupation: props.initialValues?.father_occupation ?? '',
    father_contact: props.initialValues?.father_contact ?? '',
    mother_name: props.initialValues?.mother_name ?? '',
    mother_occupation: props.initialValues?.mother_occupation ?? '',
    mother_contact: props.initialValues?.mother_contact ?? '',
    spouse_name: props.initialValues?.spouse_name ?? '',
    spouse_occupation: props.initialValues?.spouse_occupation ?? '',
    spouse_contact: props.initialValues?.spouse_contact ?? '',
    spouse_salary: props.initialValues?.spouse_salary ?? null,
    spouse_salary_unit: props.initialValues?.spouse_salary_unit ?? 'per_month',
    emergency_contact_name: props.initialValues?.emergency_contact_name ?? '',
    emergency_contact_relationship: props.initialValues?.emergency_contact_relationship ?? '',
    emergency_contact_phone: props.initialValues?.emergency_contact_phone ?? '',
    emergency_contact_address: props.initialValues?.emergency_contact_address ?? '',
  },
})

// ─── Preset Options ───────────────────────────────────────────────────────────
const salaryUnitOptions = [
  { label: '/ month', value: 'per_month' },
  { label: '/ day', value: 'per_day' },
  { label: '/ year', value: 'per_year' },
]

const livingSituationOptions = [
  {
    label: 'Living with parents and siblings',
    value: 'living in his/her parents house together with his/her siblings',
  },
  {
    label: 'Living with parents',
    value: 'living with parents',
  },
  {
    label: 'Living with spouse and children',
    value: 'living with spouse and children',
  },
  {
    label: 'Living with spouse',
    value: 'living with spouse',
  },
  {
    label: 'Living with children (single parent)',
    value: 'living with children',
  },
  {
    label: 'Living alone in a rented house / room',
    value: 'living alone in a rented apartment',
  },
  {
    label: 'Living with relatives',
    value: 'living with relatives',
  },
  {
    label: 'Living in a dormitory / boarding house',
    value: 'living in a boarding house',
  },
  {
    label: 'Living with in-laws',
    value: 'living with in-laws',
  },
]

const occupationOptions = [
  'Housewife',
  'Farmer',
  'Fisherman',
  'Construction Worker',
  'Carpenter / Mason',
  'Welder / Electrician',
  'Factory Worker',
  'Tricycle / Jeepney / Bus Driver',
  'Private / Company Driver',
  'Vendor / Sari-Sari Store Owner',
  'Security Guard',
  'Domestic Helper / Household Worker',
  'Mechanic',
  'Teacher',
  'Nurse / Healthcare Worker',
  'Office Staff / Clerk',
  'Government Employee',
  'Self-Employed / Business Owner',
  'Overseas Filipino Worker (OFW)',
  'Retired',
  'Deceased',
  'Unemployed',
]

// ─── Watch & Emits ────────────────────────────────────────────────────────────
watch(
  values,
  (v) => emit('validate', v),
  { deep: true },
)

const onInvalid = ({ errors }: any) => {
  const fields = Object.keys(errors)
  toast.add({
    severity: 'error',
    summary: 'Missing Family & Emergency Details',
    detail: `Please check: ${fields.slice(0, 3).join(', ')}${fields.length > 3 ? '...' : ''}`,
    life: 5000,
  })
}

const onNext = handleSubmit((data) => {
  emit('next', data)
}, onInvalid)
</script>

<template>
  <form class="flex flex-col gap-6" @submit.prevent="onNext">
    <!-- ─── Info Banner ──────────────────────────────────────────────────────── -->
    <div class="flex items-start gap-2.5 px-3.5 py-3 bg-amber-50 border border-amber-200 rounded-xl text-xs sm:text-sm text-amber-900">
      <i class="pi pi-info-circle text-amber-600 mt-0.5 shrink-0 text-sm" />
      <span>
        Parents and Emergency Contact details are <strong>mandatory</strong> for official AIS generation, deployment records, and embassy verification.
      </span>
    </div>

    <!-- ─── 1. Household & Living Situation (AIS Sentences) ──────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-home text-apricot-500" />
        Household &amp; Living Situation
      </h3>
      <p class="text-[11px] sm:text-xs text-blueberry-400 mb-4">
        Used on the AIS Family Background section (living situation + birth order sentences).
      </p>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-xl bg-apricot-50/70 border border-apricot-200">
        <!-- Living Situation -->
        <div class="md:col-span-3">
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Living Situation
          </label>
          <Select
            :model-value="values.living_situation ?? ''"
            :options="livingSituationOptions"
            option-label="label"
            option-value="value"
            placeholder="Select or type living situation..."
            editable
            filter
            show-clear
            class="w-full text-xs sm:text-sm"
            @update:model-value="(v) => setFieldValue('living_situation', v || null)"
          />
          <p class="text-[10px] text-blueberry-400 mt-1 truncate">
            Printed on AIS as:
            <em class="text-blueberry-600">
              {{ values.living_situation || 'living in his/her parents house together with his/her siblings' }}
            </em>
          </p>
        </div>

        <!-- Birth Order -->
        <div class="flex flex-col gap-1">
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 uppercase tracking-wide">
            Birth Order
          </label>
          <InputNumber
            :model-value="values.birth_order ?? undefined"
            placeholder="e.g. 2"
            :min="1"
            :max="20"
            fluid
            class="w-full"
            input-class="w-full !text-xs sm:!text-sm !py-2"
            @update:model-value="(v) => setFieldValue('birth_order', v ?? null)"
          />
          <p class="text-[10px] text-blueberry-400 mt-0.5">2 &rarr; “2nd child”</p>
        </div>

        <!-- Total Siblings -->
        <div class="flex flex-col gap-1">
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 uppercase tracking-wide">
            Total Siblings
          </label>
          <InputNumber
            :model-value="values.siblings_count ?? undefined"
            placeholder="e.g. 4"
            :min="0"
            :max="30"
            fluid
            class="w-full"
            input-class="w-full !text-xs sm:!text-sm !py-2"
            @update:model-value="(v) => setFieldValue('siblings_count', v ?? null)"
          />
        </div>

        <!-- Siblings Note -->
        <div class="flex flex-col gap-1">
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 uppercase tracking-wide">
            Siblings Note
          </label>
          <InputText
            :model-value="values.siblings_description ?? ''"
            placeholder="e.g. all boys"
            class="w-full text-xs sm:text-sm"
            @update:model-value="(v) => setFieldValue('siblings_description', v || null)"
          />
          <p class="text-[10px] text-blueberry-400 mt-0.5 truncate">
            Prints as: <em>2nd child among 4 siblings (all boys)</em>
          </p>
        </div>
      </div>
    </div>

    <!-- ─── 2. Parents Information ───────────────────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 mb-4 flex items-center gap-2">
        <i class="pi pi-users text-apricot-500" />
        Parents Information
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <!-- Father -->
        <div class="space-y-3 p-3.5 sm:p-4 rounded-xl bg-appleCore-50/70 border border-appleCore-100">
          <p class="text-xs font-bold text-blueberry-700 uppercase tracking-wider">Father</p>
          <div>
            <label class="block text-[11px] sm:text-xs font-medium text-blueberry-700 mb-1">
              Full Name <span class="text-red-500 font-bold">*</span>
            </label>
            <InputText
              :model-value="values.father_name ?? ''"
              placeholder="Father's full name"
              class="w-full text-xs sm:text-sm"
              :invalid="!!errors.father_name"
              @update:model-value="(v) => setFieldValue('father_name', v || '')"
            />
            <small v-if="errors.father_name" class="text-red-500 text-[11px] font-semibold">{{ errors.father_name }}</small>
          </div>

          <div>
            <label class="block text-[11px] sm:text-xs font-medium text-blueberry-700 mb-1">
              Occupation <span class="text-red-500 font-bold">*</span>
            </label>
            <Select
              :model-value="values.father_occupation ?? ''"
              :options="occupationOptions"
              placeholder="Select or type occupation..."
              editable
              filter
              show-clear
              class="w-full text-xs sm:text-sm"
              :invalid="!!errors.father_occupation"
              @update:model-value="(v) => setFieldValue('father_occupation', v || '')"
            />
            <small v-if="errors.father_occupation" class="text-red-500 text-[11px] font-semibold">{{ errors.father_occupation }}</small>
          </div>

          <div>
            <label class="block text-[11px] sm:text-xs font-medium text-blueberry-700 mb-1">Contact Number</label>
            <InputText
              :model-value="values.father_contact ?? ''"
              placeholder="e.g. 09xxxxxxxxx"
              class="w-full text-xs sm:text-sm"
              @update:model-value="(v) => setFieldValue('father_contact', v || null)"
            />
          </div>
        </div>

        <!-- Mother -->
        <div class="space-y-3 p-3.5 sm:p-4 rounded-xl bg-appleCore-50/70 border border-appleCore-100">
          <p class="text-xs font-bold text-blueberry-700 uppercase tracking-wider">Mother</p>
          <div>
            <label class="block text-[11px] sm:text-xs font-medium text-blueberry-700 mb-1">
              Full Name <span class="text-red-500 font-bold">*</span>
            </label>
            <InputText
              :model-value="values.mother_name ?? ''"
              placeholder="Mother's full name"
              class="w-full text-xs sm:text-sm"
              :invalid="!!errors.mother_name"
              @update:model-value="(v) => setFieldValue('mother_name', v || '')"
            />
            <small v-if="errors.mother_name" class="text-red-500 text-[11px] font-semibold">{{ errors.mother_name }}</small>
          </div>

          <div>
            <label class="block text-[11px] sm:text-xs font-medium text-blueberry-700 mb-1">
              Occupation <span class="text-red-500 font-bold">*</span>
            </label>
            <Select
              :model-value="values.mother_occupation ?? ''"
              :options="occupationOptions"
              placeholder="Select or type occupation..."
              editable
              filter
              show-clear
              class="w-full text-xs sm:text-sm"
              :invalid="!!errors.mother_occupation"
              @update:model-value="(v) => setFieldValue('mother_occupation', v || '')"
            />
            <small v-if="errors.mother_occupation" class="text-red-500 text-[11px] font-semibold">{{ errors.mother_occupation }}</small>
          </div>

          <div>
            <label class="block text-[11px] sm:text-xs font-medium text-blueberry-700 mb-1">Contact Number</label>
            <InputText
              :model-value="values.mother_contact ?? ''"
              placeholder="e.g. 09xxxxxxxxx"
              class="w-full text-xs sm:text-sm"
              @update:model-value="(v) => setFieldValue('mother_contact', v || null)"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- ─── 3. Spouse Information ────────────────────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-heart text-apricot-500" />
        Spouse Information
        <span v-if="props.civilStatus === 'married'" class="text-xs font-bold text-red-500">(Required for Married)</span>
        <span v-else class="text-xs font-normal text-blueberry-400">(Optional / if married)</span>
      </h3>
      <p class="text-[11px] sm:text-xs text-blueberry-400 mb-4">Provide spouse details if the applicant is married.</p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-xl bg-appleCore-50/70 border border-appleCore-100">
        <div>
          <label class="block text-[11px] sm:text-xs font-medium text-blueberry-700 mb-1">
            Full Name <span v-if="props.civilStatus === 'married'" class="text-red-500 font-bold">*</span>
          </label>
          <InputText
            :model-value="values.spouse_name ?? ''"
            placeholder="Spouse's full name"
            class="w-full text-xs sm:text-sm"
            :invalid="!!errors.spouse_name"
            @update:model-value="(v) => setFieldValue('spouse_name', v || null)"
          />
          <small v-if="errors.spouse_name" class="text-red-500 text-[11px] font-semibold">{{ errors.spouse_name }}</small>
        </div>

        <div>
          <label class="block text-[11px] sm:text-xs font-medium text-blueberry-700 mb-1">Contact Number</label>
          <InputText
            :model-value="values.spouse_contact ?? ''"
            placeholder="e.g. 09xxxxxxxxx"
            class="w-full text-xs sm:text-sm"
            @update:model-value="(v) => setFieldValue('spouse_contact', v || null)"
          />
        </div>

        <div>
          <label class="block text-[11px] sm:text-xs font-medium text-blueberry-700 mb-1">
            Occupation <span v-if="props.civilStatus === 'married'" class="text-red-500 font-bold">*</span>
          </label>
          <Select
            :model-value="values.spouse_occupation ?? ''"
            :options="occupationOptions"
            placeholder="Select or type occupation..."
            editable
            filter
            show-clear
            class="w-full text-xs sm:text-sm"
            :invalid="!!errors.spouse_occupation"
            @update:model-value="(v) => setFieldValue('spouse_occupation', v || null)"
          />
          <small v-if="errors.spouse_occupation" class="text-red-500 text-[11px] font-semibold">{{ errors.spouse_occupation }}</small>
        </div>

        <div>
          <label class="block text-[11px] sm:text-xs font-medium text-blueberry-700 mb-1">Spouse Salary</label>
          <div class="flex items-center gap-2">
            <InputNumber
              :model-value="values.spouse_salary ?? undefined"
              placeholder="0"
              :min="0"
              fluid
              class="flex-1 min-w-0"
              input-class="w-full !text-xs sm:!text-sm !py-2"
              @update:model-value="(v) => setFieldValue('spouse_salary', v ?? null)"
            />
            <Select
              :model-value="values.spouse_salary_unit ?? 'per_month'"
              :options="salaryUnitOptions"
              option-label="label"
              option-value="value"
              class="w-28 sm:w-36 shrink-0 text-xs sm:text-sm"
              :pt="{
                label: { class: '!py-2 !px-2 !text-xs truncate font-medium' },
                dropdown: { class: '!w-6' },
              }"
              @update:model-value="(v) => setFieldValue('spouse_salary_unit', v)"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- ─── 4. Emergency Contact ─────────────────────────────────────────────── -->
    <div class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm">
      <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 mb-1 flex items-center gap-2">
        <i class="pi pi-phone text-apricot-500" />
        Emergency Contact <span class="text-red-500 font-bold">*</span>
      </h3>
      <p class="text-[11px] sm:text-xs text-blueberry-400 mb-4">
        Person to contact in case of emergency during deployment.
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        <div>
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Full Name <span class="text-red-500 font-bold">*</span>
          </label>
          <InputText
            :model-value="values.emergency_contact_name ?? ''"
            placeholder="Emergency contact full name"
            class="w-full text-xs sm:text-sm"
            :invalid="!!errors.emergency_contact_name"
            @update:model-value="(v) => setFieldValue('emergency_contact_name', v || '')"
          />
          <small v-if="errors.emergency_contact_name" class="text-red-500 text-[11px] font-semibold">{{ errors.emergency_contact_name }}</small>
        </div>

        <div>
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Relationship <span class="text-red-500 font-bold">*</span>
          </label>
          <InputText
            :model-value="values.emergency_contact_relationship ?? ''"
            placeholder="e.g. Brother, Aunt, Close Friend..."
            class="w-full text-xs sm:text-sm"
            :invalid="!!errors.emergency_contact_relationship"
            @update:model-value="(v) => setFieldValue('emergency_contact_relationship', v || '')"
          />
          <small v-if="errors.emergency_contact_relationship" class="text-red-500 text-[11px] font-semibold">{{ errors.emergency_contact_relationship }}</small>
        </div>

        <div>
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Phone Number <span class="text-red-500 font-bold">*</span>
          </label>
          <InputText
            :model-value="values.emergency_contact_phone ?? ''"
            placeholder="e.g. 09xxxxxxxxx"
            class="w-full text-xs sm:text-sm"
            :invalid="!!errors.emergency_contact_phone"
            @update:model-value="(v) => setFieldValue('emergency_contact_phone', v || '')"
          />
          <small v-if="errors.emergency_contact_phone" class="text-red-500 text-[11px] font-semibold">{{ errors.emergency_contact_phone }}</small>
        </div>

        <div>
          <label class="block text-[11px] sm:text-xs font-semibold text-blueberry-700 mb-1.5 uppercase tracking-wide">
            Address
          </label>
          <InputText
            :model-value="values.emergency_contact_address ?? ''"
            placeholder="Full home address"
            class="w-full text-xs sm:text-sm"
            @update:model-value="(v) => setFieldValue('emergency_contact_address', v || null)"
          />
        </div>
      </div>
    </div>

    <!-- ─── Navigation ───────────────────────────────────────────────────────── -->
    <div class="flex items-center justify-between gap-3 pt-2">
      <Button
        type="button"
        label="Back"
        icon="pi pi-arrow-left"
        severity="secondary"
        outlined
        size="small"
        class="!text-xs sm:!text-sm"
        @click="emit('back')"
      />
      <Button
        type="submit"
        label="Next"
        icon="pi pi-arrow-right"
        icon-pos="right"
        size="small"
        class="!bg-apricot-500 hover:!bg-apricot-600 !border-apricot-500 !text-white !text-xs sm:!text-sm font-semibold"
      />
    </div>
  </form>
</template>