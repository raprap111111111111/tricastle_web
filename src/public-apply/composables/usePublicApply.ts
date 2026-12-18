// src/public-apply/composables/usePublicApply.ts
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { publicApplyApi } from '../services/publicApplyApi'

export interface RegisteredApplicantData {
  id: number
  applicant_code: string
  full_name: string
  email?: string
  applied_position?: string
  photo_url?: string | null
}

export function usePublicApply() {
  const router = useRouter()
  const loading = ref(false)
  const errorMessage = ref('')
  const registeredData = ref<RegisteredApplicantData | null>(null)

  /**
   * Unpacks nested step objects (e.g. { documents: { id_photo: File } })
   * into a flat dictionary while preserving top-level array objects.
   */
  function flattenPayload(raw: Record<string, any>): Record<string, any> {
    const flat: Record<string, any> = {}
    const stepKeys = ['personal', 'physical', 'documents', 'deployment', 'family', 'lifestyle']

    for (const [key, val] of Object.entries(raw)) {
      if (
        stepKeys.includes(key) &&
        val &&
        typeof val === 'object' &&
        !Array.isArray(val) &&
        !(val instanceof File)
      ) {
        Object.assign(flat, val)
      } else {
        flat[key] = val
      }
    }

    return flat
  }

  /**
   * Converts a JavaScript object to FormData.
   * Maps 'id_photo' and 'id_photo_file' strictly to 'id_photo'.
   */
  function buildFormData(payload: Record<string, any>): FormData {
    const formData = new FormData()
    const flatPayload = flattenPayload(payload)

    // 1. Explicitly attach ID Photo
    const photo =
      flatPayload.id_photo instanceof File
        ? flatPayload.id_photo
        : flatPayload.id_photo_file instanceof File
          ? flatPayload.id_photo_file
          : null

    if (photo) {
      formData.append('id_photo', photo)
    }

    // 2. Explicitly attach Biodata if provided
    if (flatPayload.biodata_file instanceof File) {
      formData.append('biodata_file', flatPayload.biodata_file)
    }

    // 3. Process remaining scalar and nested fields
    for (const [key, val] of Object.entries(flatPayload)) {
      if (
        key === 'id_photo' ||
        key === 'id_photo_file' ||
        key === 'biodata_file' ||
        val === undefined ||
        val === null ||
        val === ''
      ) {
        continue
      }

      if (val instanceof File || val instanceof Blob) {
        formData.append(key, val)
      } else if (val instanceof Date) {
        const yyyy = val.getFullYear()
        const mm = String(val.getMonth() + 1).padStart(2, '0')
        const dd = String(val.getDate()).padStart(2, '0')
        formData.append(key, `${yyyy}-${mm}-${dd}`)
      } else if (Array.isArray(val) || (typeof val === 'object' && val !== null)) {
        formData.append(key, JSON.stringify(val))
      } else if (typeof val === 'boolean') {
        formData.append(key, val ? '1' : '0')
      } else {
        formData.append(key, String(val))
      }
    }

    return formData
  }

  async function submitApplication(payload: Record<string, any> | FormData) {
    loading.value = true
    errorMessage.value = ''

    try {
      const body: FormData = payload instanceof FormData ? payload : buildFormData(payload)

      // Do NOT set 'Content-Type' manually here;
      // Axios and browser automatically set 'multipart/form-data; boundary=...'
      const { data } = await publicApplyApi.post('/apply', body)

      const applicant: RegisteredApplicantData | null =
        data?.applicant ?? data?.data ?? null

      registeredData.value = applicant

      // Navigate to success page with query params
      await router.push({
        name: 'public.apply.success',
        query: {
          code: applicant?.applicant_code || '',
          name: applicant?.full_name || '',
        },
      })

      return data
    } catch (err: any) {
      if (err.response?.data?.errors) {
        const errorsObj = err.response.data.errors
        errorMessage.value = Object.values(errorsObj)
          .flat()
          .join('\n')
      } else {
        errorMessage.value =
          err.response?.data?.message ??
          'Failed to submit application. Please check your details.'
      }

      throw err
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    errorMessage,
    registeredData,
    submitApplication,
  }
}