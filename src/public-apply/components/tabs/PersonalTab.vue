<!-- src/public-apply/components/tabs/PersonalTab.vue -->
<script setup lang="ts">
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import { computed, ref, watch, onUnmounted } from 'vue'
import { useToast } from 'primevue/usetoast'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import InputNumber from 'primevue/inputnumber'
import Password from 'primevue/password'
import Button from 'primevue/button'

import publicApplyApi from '@/public-apply/services/publicApplyApi'

export interface PublicPersonalFormValues {
  first_name: string
  middle_name?: string | null
  last_name: string
  suffix?: string | null
  email: string
  password?: string
  password_confirmation?: string
  phone?: string | null
  mobile: string
  date_of_birth: string | null
  birthplace: string
  gender: 'male' | 'female' | null
  civil_status: string | null
  religion: string
  nationality: string
  number_of_children: number
  facebook_url?: string | null
}

const props = defineProps<{
  initialValues?: PublicPersonalFormValues | null
}>()

const emit = defineEmits<{
  (e: 'next', values: PublicPersonalFormValues): void
  (e: 'validate', values: PublicPersonalFormValues | null): void
}>()

const toast = useToast()

const publicPersonalSchema = z
  .object({
    first_name: z.string().trim().min(1, 'First name is required').max(100),
    middle_name: z.string().trim().max(100).nullable().optional(),
    last_name: z.string().trim().min(1, 'Last name is required').max(100),
    suffix: z.string().trim().max(20).nullable().optional(),
    date_of_birth: z.string().min(1, 'Date of birth is required'),
    email: z.string().trim().email('Please enter a valid email address').max(255),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    password_confirmation: z.string().min(1, 'Please confirm your password'),
    mobile: z.string().trim().min(1, 'Mobile number is required').max(30),
    phone: z.string().trim().max(30).nullable().optional(),
    gender: z.enum(['male', 'female'], { errorMap: () => ({ message: 'Gender is required' }) }),
    civil_status: z.string().min(1, 'Civil status is required'),
    religion: z.string().trim().min(1, 'Religion is required').max(100),
    birthplace: z.string().trim().min(1, 'Birthplace is required').max(150),
    nationality: z.string().trim().min(1, 'Nationality is required').max(100),
    number_of_children: z.number().min(0).max(30),
    facebook_url: z.string().trim().url('Invalid Facebook URL').nullable().optional().or(z.literal('')),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: 'Passwords do not match',
    path: ['password_confirmation'],
  })

const { handleSubmit, defineField, errors, values } = useForm<PublicPersonalFormValues>({
  validationSchema: toTypedSchema(publicPersonalSchema),
  initialValues: {
    first_name: props.initialValues?.first_name ?? '',
    middle_name: props.initialValues?.middle_name ?? '',
    last_name: props.initialValues?.last_name ?? '',
    suffix: props.initialValues?.suffix ?? '',
    email: props.initialValues?.email ?? '',
    password: props.initialValues?.password ?? '',
    password_confirmation: props.initialValues?.password_confirmation ?? '',
    phone: props.initialValues?.phone ?? '',
    mobile: props.initialValues?.mobile ?? '',
    date_of_birth: props.initialValues?.date_of_birth ?? null,
    birthplace: props.initialValues?.birthplace ?? '',
    gender: props.initialValues?.gender ?? null,
    civil_status: props.initialValues?.civil_status ?? null,
    religion: props.initialValues?.religion ?? '',
    nationality: props.initialValues?.nationality ?? 'Filipino',
    number_of_children: props.initialValues?.number_of_children ?? 0,
    facebook_url: props.initialValues?.facebook_url ?? '',
  },
})

const [first_name] = defineField('first_name')
const [middle_name] = defineField('middle_name')
const [last_name] = defineField('last_name')
const [suffix] = defineField('suffix')
const [email] = defineField('email')
const [password] = defineField('password')
const [password_confirmation] = defineField('password_confirmation')
const [phone] = defineField('phone')
const [mobile] = defineField('mobile')
const [date_of_birth] = defineField('date_of_birth')
const [birthplace] = defineField('birthplace')
const [gender] = defineField('gender')
const [civil_status] = defineField('civil_status')
const [religion] = defineField('religion')
const [nationality] = defineField('nationality')
const [number_of_children] = defineField('number_of_children')
const [facebook_url] = defineField('facebook_url')

// ─── Fast Birthday Selector ──────────────────────────────────────────────────
const currentYear = new Date().getFullYear()
const maxAllowedYear = currentYear - 18
const minAllowedYear = 1950

const yearOptions = computed(() => {
  const yrs: { label: string; value: string }[] = []
  for (let y = maxAllowedYear; y >= minAllowedYear; y--) {
    yrs.push({ label: String(y), value: String(y) })
  }
  return yrs
})

const monthOptions = [
  { label: '01 - Jan', value: '01' },
  { label: '02 - Feb', value: '02' },
  { label: '03 - Mar', value: '03' },
  { label: '04 - Apr', value: '04' },
  { label: '05 - May', value: '05' },
  { label: '06 - Jun', value: '06' },
  { label: '07 - Jul', value: '07' },
  { label: '08 - Aug', value: '08' },
  { label: '09 - Sep', value: '09' },
  { label: '10 - Oct', value: '10' },
  { label: '11 - Nov', value: '11' },
  { label: '12 - Dec', value: '12' },
]

const initialDobParts = (props.initialValues?.date_of_birth ?? '').split('-')
const birthYear = ref<string | null>(initialDobParts[0] || null)
const birthMonth = ref<string | null>(initialDobParts[1] || null)
const birthDay = ref<string | null>(initialDobParts[2] || null)

const dayOptions = computed(() => {
  let totalDays = 31
  if (birthMonth.value) {
    const m = parseInt(birthMonth.value, 10)
    if ([4, 6, 9, 11].includes(m)) {
      totalDays = 30
    } else if (m === 2) {
      const y = birthYear.value ? parseInt(birthYear.value, 10) : 2000
      const isLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
      totalDays = isLeap ? 29 : 28
    }
  }
  const days: { label: string; value: string }[] = []
  for (let d = 1; d <= totalDays; d++) {
    const val = String(d).padStart(2, '0')
    days.push({ label: val, value: val })
  }
  return days
})

watch([birthYear, birthMonth, birthDay], () => {
  if (birthYear.value && birthMonth.value && birthDay.value) {
    date_of_birth.value = `${birthYear.value}-${birthMonth.value}-${birthDay.value}`
  } else {
    date_of_birth.value = null
  }
})

// ─── Email Domain Selector ────────────────────────────────────────────────────
const domainOptions = [
  { label: '@gmail.com', value: '@gmail.com' },
  { label: '@yahoo.com', value: '@yahoo.com' },
  { label: '@outlook.com', value: '@outlook.com' },
  { label: '@hotmail.com', value: '@hotmail.com' },
  { label: '@icloud.com', value: '@icloud.com' },
  { label: 'Other / Custom', value: 'custom' },
]

const rawInitialEmail = props.initialValues?.email ?? ''
let initialUsername = ''
let initialDomain = '@gmail.com'
let initialCustomDomain = ''

if (rawInitialEmail) {
  const parts = rawInitialEmail.split('@')
  if (parts.length === 2) {
    initialUsername = parts[0]
    const fullDomain = '@' + parts[1]
    const matched = domainOptions.find((d) => d.value.toLowerCase() === fullDomain.toLowerCase())
    if (matched) {
      initialDomain = matched.value
    } else {
      initialDomain = 'custom'
      initialCustomDomain = '@' + parts[1]
    }
  } else {
    initialUsername = rawInitialEmail
  }
}

const emailUsername = ref(initialUsername)
const emailDomain = ref(initialDomain)
const customDomain = ref(initialCustomDomain)

function syncEmail() {
  const uname = emailUsername.value.trim()
  if (!uname) {
    email.value = ''
    return
  }
  if (uname.includes('@')) {
    const parts = uname.split('@')
    emailUsername.value = parts[0]
    emailDomain.value = 'custom'
    customDomain.value = '@' + parts[1]
    email.value = uname
    return
  }
  let domain = emailDomain.value
  if (domain === 'custom') {
    let cDom = customDomain.value.trim()
    if (cDom && !cDom.startsWith('@')) cDom = '@' + cDom
    domain = cDom
  }
  email.value = uname ? `${uname}${domain}` : ''
}

watch([emailUsername, emailDomain, customDomain], syncEmail, { immediate: true })

const genderOptions = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
]

const civilOptions = [
  { label: 'Single', value: 'single' },
  { label: 'Married', value: 'married' },
  { label: 'Widowed', value: 'widowed' },
  { label: 'Separated', value: 'separated' },
  { label: 'Divorced', value: 'divorced' },
  { label: 'Live-in Partner', value: 'live_in_partner' },
]

const religionOptions = [
  { label: 'Roman Catholic', value: 'Roman Catholic' },
  { label: 'Christian (Born Again)', value: 'Christian (Born Again)' },
  { label: 'Iglesia ni Cristo', value: 'Iglesia ni Cristo' },
  { label: 'Islam', value: 'Islam' },
  { label: 'Seventh-day Adventist', value: 'Seventh-day Adventist' },
  { label: "Jehovah's Witnesses", value: "Jehovah's Witnesses" },
  { label: 'Baptist', value: 'Baptist' },
  { label: 'Protestant', value: 'Protestant' },
  { label: 'None / Agnostic', value: 'None' },
  { label: 'Other', value: 'Other' },
]

// ─── Duplicate Checker ────────────────────────────────────────────────────────
const emailStatus = ref<'idle' | 'checking' | 'available' | 'taken'>('idle')
const emailDuplicateMsg = ref<string>('')
let emailTimer: ReturnType<typeof setTimeout> | undefined
let activeAbortController: AbortController | null = null
let lastCheckedEmail = ''

watch(email, (newEmail) => {
  if (emailTimer) clearTimeout(emailTimer)
  if (activeAbortController) {
    activeAbortController.abort()
    activeAbortController = null
  }

  const cleanEmail = (newEmail ?? '').trim().toLowerCase()
  if (!cleanEmail || !cleanEmail.includes('@') || cleanEmail.length < 5) {
    emailStatus.value = 'idle'
    emailDuplicateMsg.value = ''
    return
  }

  if (cleanEmail === lastCheckedEmail) return

  emailTimer = setTimeout(async () => {
    emailStatus.value = 'checking'
    activeAbortController = new AbortController()

    try {
      const res = await publicApplyApi.post(
        '/check-duplicates',
        { email: cleanEmail },
        { signal: activeAbortController.signal, timeout: 4000 }
      )
      const data = res.data?.data ?? res.data
      const duplicates = data?.duplicates ?? []
      const emailDup = duplicates.find((d: any) => d.type === 'email')

      if (emailDup) {
        emailStatus.value = 'taken'
        emailDuplicateMsg.value = emailDup.message || 'This email is already registered.'
      } else {
        emailStatus.value = 'available'
        emailDuplicateMsg.value = ''
      }
      lastCheckedEmail = cleanEmail
    } catch (err: any) {
      if (err?.code !== 'ERR_CANCELED' && err?.name !== 'CanceledError') {
        emailStatus.value = 'idle'
      }
    } finally {
      activeAbortController = null
    }
  }, 500)
})

onUnmounted(() => {
  if (emailTimer) clearTimeout(emailTimer)
  if (activeAbortController) activeAbortController.abort()
})

const onInvalid = ({ errors: errs }: any) => {
  const fields = Object.keys(errs)
  toast.add({
    severity: 'error',
    summary: 'Missing Required Information',
    detail: `Please fill in all required fields: ${fields.slice(0, 3).join(', ')}${fields.length > 3 ? '...' : ''}`,
    life: 5000,
  })
}

const onSubmit = handleSubmit((formValues) => {
  if (emailStatus.value === 'taken') {
    toast.add({
      severity: 'error',
      summary: 'Email Taken',
      detail: 'Please provide a different email address.',
      life: 5000,
    })
    return
  }
  emit('next', formValues)
}, onInvalid)
</script>

<template>
  <form class="flex flex-col gap-6" @submit.prevent="onSubmit">
    <section class="bg-white rounded-2xl border border-appleCore-100 p-4 sm:p-6 shadow-sm flex flex-col gap-6">
      <!-- ─── 1. Personal Information ────────────────────────── -->
      <div>
        <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 mb-4 flex items-center gap-2">
          <i class="pi pi-user text-apricot-500" />Personal Information
        </h3>

        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
          <!-- First Name -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-700">
              First Name <span class="text-red-500 font-bold">*</span>
            </label>
            <InputText v-model="first_name" placeholder="Juan" :invalid="!!errors.first_name"
              class="w-full text-xs sm:text-sm" />
            <small v-if="errors.first_name" class="text-red-500 text-[11px] font-semibold">{{ errors.first_name
              }}</small>
          </div>

          <!-- Middle Name -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-700">Middle
              Name</label>
            <InputText v-model="middle_name" placeholder="Santos" class="w-full text-xs sm:text-sm" />
          </div>

          <!-- Last Name -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-700">
              Last Name <span class="text-red-500 font-bold">*</span>
            </label>
            <InputText v-model="last_name" placeholder="Dela Cruz" :invalid="!!errors.last_name"
              class="w-full text-xs sm:text-sm" />
            <small v-if="errors.last_name" class="text-red-500 text-[11px] font-semibold">{{ errors.last_name }}</small>
          </div>

          <!-- Suffix -->
          <div class="flex flex-col gap-1">
            <label
              class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-700">Suffix</label>
            <InputText v-model="suffix" placeholder="Jr., Sr., III" class="w-full text-xs sm:text-sm" />
          </div>

          <!-- Gender -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-700">
              Gender <span class="text-red-500 font-bold">*</span>
            </label>
            <Select v-model="gender" :options="genderOptions" option-label="label" option-value="value"
              placeholder="Select gender" class="w-full text-xs sm:text-sm" :invalid="!!errors.gender" />
            <small v-if="errors.gender" class="text-red-500 text-[11px] font-semibold">{{ errors.gender }}</small>
          </div>

          <!-- Civil Status -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-700">
              Civil Status <span class="text-red-500 font-bold">*</span>
            </label>
            <Select v-model="civil_status" :options="civilOptions" option-label="label" option-value="value"
              placeholder="Select status" class="w-full text-xs sm:text-sm" :invalid="!!errors.civil_status" />
            <small v-if="errors.civil_status" class="text-red-500 text-[11px] font-semibold">{{ errors.civil_status
              }}</small>
          </div>

          <!-- Birthplace -->
          <div class="flex flex-col gap-1 sm:col-span-2 md:col-span-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-700">
              Birthplace <span class="text-red-500 font-bold">*</span>
            </label>
            <InputText v-model="birthplace" placeholder="City / Municipality, Province"
              class="w-full text-xs sm:text-sm" :invalid="!!errors.birthplace" />
            <small v-if="errors.birthplace" class="text-red-500 text-[11px] font-semibold">{{ errors.birthplace
              }}</small>
          </div>

          <!-- Religion -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-700">
              Religion <span class="text-red-500 font-bold">*</span>
            </label>
            <Select v-model="religion" :options="religionOptions" option-label="label" option-value="value"
              placeholder="Select religion" class="w-full text-xs sm:text-sm" editable :invalid="!!errors.religion" />
            <small v-if="errors.religion" class="text-red-500 text-[11px] font-semibold">{{ errors.religion }}</small>
          </div>

          <!-- Nationality -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-700">
              Nationality <span class="text-red-500 font-bold">*</span>
            </label>
            <InputText v-model="nationality" placeholder="Filipino" class="w-full text-xs sm:text-sm"
              :invalid="!!errors.nationality" />
            <small v-if="errors.nationality" class="text-red-500 text-[11px] font-semibold">{{ errors.nationality
              }}</small>
          </div>

          <!-- Date of Birth -->
          <div class="flex flex-col gap-1 sm:col-span-2">
            <label
              class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-700 flex items-center justify-between">
              <span>Date of Birth <span class="text-red-500 font-bold">*</span></span>
              <span class="text-[10px] text-blueberry-400 font-normal">Year &rarr; Month &rarr; Day</span>
            </label>

            <div class="grid grid-cols-3 gap-1.5 sm:gap-2">
              <Select v-model="birthYear" :options="yearOptions" option-label="label" option-value="value"
                placeholder="Year" size="small" class="w-full !min-w-0 !text-xs" :invalid="!!errors.date_of_birth" />
              <Select v-model="birthMonth" :options="monthOptions" option-label="label" option-value="value"
                placeholder="Month" size="small" class="w-full !min-w-0 !text-xs" :invalid="!!errors.date_of_birth" />
              <Select v-model="birthDay" :options="dayOptions" option-label="label" option-value="value"
                placeholder="Day" size="small" class="w-full !min-w-0 !text-xs" :invalid="!!errors.date_of_birth" />
            </div>
            <small v-if="errors.date_of_birth" class="text-red-500 text-[11px] font-semibold">{{ errors.date_of_birth
              }}</small>
          </div>

          <!-- Number of Children -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-700">
              Number of Children <span class="text-red-500 font-bold">*</span>
            </label>
            <InputNumber v-model="number_of_children" :min="0" :max="30" show-buttons button-layout="horizontal" fluid
              class="w-full" input-class="!text-center !text-xs sm:!text-sm !py-2" />
          </div>
          <!-- Facebook URL -->
          <div class="flex flex-col gap-1 md:col-span-3">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-700">
              <i class="pi pi-facebook text-blue-600 mr-1 text-xs" />Facebook Profile URL
            </label>
            <InputText v-model="facebook_url" placeholder="https://www.facebook.com/username"
              class="w-full text-xs sm:text-sm" />
          </div>
        </div>
      </div>

      <!-- ─── 2. Credentials Card ────────────────────────────── -->
      <div class="rounded-xl p-4 sm:p-5 bg-apricot-50/60 border border-apricot-200 shadow-xs">
        <h4 class="text-xs sm:text-sm font-bold text-blueberry-900 mb-3 flex items-center gap-2">
          <i class="pi pi-key text-apricot-600" />
          Applicant Portal Login Credentials <span class="text-red-500 font-bold">*</span>
        </h4>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          <!-- Email Address -->
          <div class="flex flex-col gap-1 md:col-span-2">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-800">
              Email Address <span class="text-red-500 font-bold">*</span>
            </label>
            <div class="flex flex-col sm:flex-row items-stretch gap-2">
              <div class="relative flex-1 min-w-0">
                <InputText v-model="emailUsername" placeholder="juan.delacruz"
                  class="w-full pr-9 bg-white text-xs sm:text-sm"
                  :invalid="!!errors.email || emailStatus === 'taken'" />
              </div>
              <Select v-model="emailDomain" :options="domainOptions" option-label="label" option-value="value"
                class="w-full sm:w-44 bg-white text-xs sm:text-sm" />
              <InputText v-if="emailDomain === 'custom'" v-model="customDomain" placeholder="@domain.com"
                class="w-full sm:w-40 bg-white text-xs sm:text-sm" />
            </div>
            <p v-if="emailUsername" class="text-[11px] text-blueberry-600 mt-0.5">
              Login Email:
              <span class="font-bold text-blueberry-900 bg-white px-1.5 py-0.5 rounded border border-apricot-200">
                {{ email }}
              </span>
            </p>
            <small v-if="errors.email" class="text-red-500 text-[11px] font-semibold">{{ errors.email }}</small>
            <small v-else-if="emailStatus === 'taken'" class="text-red-600 font-bold text-[11px]">
              {{ emailDuplicateMsg }}
            </small>
          </div>

          <!-- Password -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-800">
              Password <span class="text-red-500 font-bold">*</span>
            </label>
            <Password v-model="password" placeholder="At least 8 characters" toggle-mask :feedback="false" fluid
              class="w-full" input-class="w-full bg-white text-xs sm:text-sm" :invalid="!!errors.password" />
            <small v-if="errors.password" class="text-red-500 text-[11px] font-semibold">{{ errors.password }}</small>
          </div>

          <!-- Confirm Password -->
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-800">
              Confirm Password <span class="text-red-500 font-bold">*</span>
            </label>
            <Password v-model="password_confirmation" placeholder="Re-enter password" toggle-mask :feedback="false"
              fluid class="w-full" input-class="w-full bg-white text-xs sm:text-sm"
              :invalid="!!errors.password_confirmation" />
            <small v-if="errors.password_confirmation" class="text-red-500 text-[11px] font-semibold">
              {{ errors.password_confirmation }}
            </small>
          </div>
        </div>
      </div>

      <!-- ─── 3. Contact Numbers ─────────────────────────────── -->
      <div>
        <h3 class="text-sm sm:text-base font-serif font-semibold text-blueberry-800 mb-3 flex items-center gap-2">
          <i class="pi pi-phone text-apricot-500" />Contact Details
        </h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-700">
              Mobile Number <span class="text-red-500 font-bold">*</span>
            </label>
            <InputText v-model="mobile" placeholder="+63 917 123 4567" :invalid="!!errors.mobile"
              class="w-full text-xs sm:text-sm" />
            <small v-if="errors.mobile" class="text-red-500 text-[11px] font-semibold">{{ errors.mobile }}</small>
          </div>

          <div class="flex flex-col gap-1">
            <label class="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-blueberry-700">Landline /
              Alternative Phone</label>
            <InputText v-model="phone" placeholder="+63 2 8123 4567" class="w-full text-xs sm:text-sm" />
          </div>
        </div>
      </div>
    </section>

    <!-- Navigation -->
    <div class="flex justify-end pt-2">
      <Button type="submit" label="Next" icon="pi pi-arrow-right" icon-pos="right" size="small"
        :loading="emailStatus === 'checking'" :disabled="emailStatus === 'taken' || emailStatus === 'checking'"
        class="!bg-apricot-500 hover:!bg-apricot-600 !border-apricot-500 !text-white" />
    </div>
  </form>
</template>