import http from '@shared/api/http'

export interface VisaGeneratePayload {
  format?: 'docx' | 'pdf' | null
  coe_number?: string | null
  purpose_of_visit?: string | null
  length_of_stay?: string | null
  arrival_date?: string | null
  port_of_entry?: string | null
  airline_name?: string | null
  hotel_name?: string | null
  hotel_tel?: string | null
  hotel_address?: string | null
  guarantor_name?: string | null
  guarantor_tel?: string | null
  guarantor_address?: string | null
  guarantor_dob?: string | null
  guarantor_sex?: 'Male' | 'Female' | null
  guarantor_relationship?: string | null
  guarantor_profession?: string | null
  guarantor_nationality?: string | null
  crime_convicted?: boolean
  imprisoned_one_year?: boolean
  deported_from_japan?: boolean
  drug_violation?: boolean
  prostitution_engaged?: boolean
  human_trafficking?: boolean
  crime_details?: string | null
  application_date?: string | null
}

export interface BulkGenerateVisaPayload extends VisaGeneratePayload {
  internship_ids?: number[]
  applicant_ids?: number[]
}

export const visaApi = {
  /**
   * Download single Visa document by Applicant ID
   */
  async downloadByApplicant(
    applicantId: number,
    payload: VisaGeneratePayload = {},
  ): Promise<{ blob: Blob; filename: string }> {
    const response = await http.post<Blob>(
      `/applicants/${applicantId}/visa-word`,
      payload,
      { responseType: 'blob' },
    )

    const blob = response.data as unknown as Blob
    const ext = payload.format === 'pdf' ? 'pdf' : 'docx'
    let filename = `JAPAN_VISA_${applicantId}.${ext}`

    const disposition =
      (response.headers?.['content-disposition'] as string | undefined) ||
      (response.headers?.['Content-Disposition'] as string | undefined)

    if (disposition) {
      const match = disposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)"?/i)
      if (match?.[1]) filename = decodeURIComponent(match[1].trim())
    }

    return { blob, filename }
  },

  /**
   * Download single Visa document by Internship ID
   */
  async downloadByInternship(
    internshipId: number,
    payload: VisaGeneratePayload = {},
  ): Promise<{ blob: Blob; filename: string }> {
    const response = await http.post<Blob>(
      `/internships/${internshipId}/visa`,
      payload,
      { responseType: 'blob' },
    )

    const blob = response.data as unknown as Blob
    const ext = payload.format === 'pdf' ? 'pdf' : 'docx'
    let filename = `JAPAN_VISA_${internshipId}.${ext}`

    const disposition =
      (response.headers?.['content-disposition'] as string | undefined) ||
      (response.headers?.['Content-Disposition'] as string | undefined)

    if (disposition) {
      const match = disposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)"?/i)
      if (match?.[1]) filename = decodeURIComponent(match[1].trim())
    }

    return { blob, filename }
  },

  /**
   * Bulk generate for multiple applicants/internships
   */
  async bulkGenerate(payload: BulkGenerateVisaPayload) {
    return http.post('/visa-applications/bulk-generate', payload, {
      responseType: 'blob',
    })
  },
}