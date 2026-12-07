import { ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import { visaApi, type VisaGeneratePayload } from '../api/visa.api'

export function useVisaDownload() {
  const toast = useToast()
  const generating = ref(false)

  /** Helper to trigger local browser download from Blob data */
  function triggerBlobDownload(data: Blob, filename: string) {
    const localUrl = window.URL.createObjectURL(data)
    const link = document.createElement('a')
    link.href = localUrl
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => window.URL.revokeObjectURL(localUrl), 1000)
  }

  /**
   * Single Applicant Visa Download
   */
  async function generateSingle(
    applicantId: number,
    payload: VisaGeneratePayload = {},
  ): Promise<boolean> {
    generating.value = true
    try {
      const { blob, filename } = await visaApi.downloadByApplicant(applicantId, payload)
      triggerBlobDownload(blob, filename)

      toast.add({
        severity: 'success',
        summary: 'Visa Application Generated',
        detail: `Downloaded ${filename} successfully.`,
        life: 3500,
      })
      return true
    } catch (err: any) {
      console.error('[Visa] Single download failed:', err)
      toast.add({
        severity: 'error',
        summary: 'Visa Generation Failed',
        detail: err?.response?.data?.message || err?.message || 'Could not generate Visa form.',
        life: 5000,
      })
      return false
    } finally {
      generating.value = false
    }
  }

  /**
   * Bulk Batch Download (Downloads documents sequentially for selected applicants)
   */
  async function generateBulk(
    applicantIds: number[],
    payload: VisaGeneratePayload = {},
  ): Promise<void> {
    if (!applicantIds.length) return

    generating.value = true
    let successCount = 0

    try {
      for (const id of applicantIds) {
        try {
          const { blob, filename } = await visaApi.downloadByApplicant(id, payload)
          triggerBlobDownload(blob, filename)
          successCount++
          // Small delay to prevent browser download throttling
          await new Promise((resolve) => setTimeout(resolve, 600))
        } catch (e) {
          console.error(`[Visa] Failed generating for applicant ID ${id}:`, e)
        }
      }

      toast.add({
        severity: successCount === applicantIds.length ? 'success' : 'warn',
        summary: 'Bulk Visa Generation Complete',
        detail: `Successfully generated ${successCount} of ${applicantIds.length} Visa applications.`,
        life: 4000,
      })
    } finally {
      generating.value = false
    }
  }

  return {
    generating,
    generateSingle,
    generateBulk,
  }
}