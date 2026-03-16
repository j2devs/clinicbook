import api from './api'

export interface ClinicStats {
  summary: {
    totalAppointments: number
    totalPatients: number
    completedCount: number
    noShowCount: number
    completionRate: number
    avgSurveyScore: number
  }
  monthlyData: Array<{
    month: string
    count: number
  }>
  sources: {
    manual: number
    booking: number
  }
}

export interface ClinicInfo {
  id: string
  email: string
  firstName: string
  lastName: string
  phone: string
  profession: string
  slug: string
  about?: string
  address?: string
}

export const clinicService = {
  getStats: async (): Promise<ClinicStats> => {
    const response = await api.get('/clinics/me/stats')
    return response.data
  },
  getInfo: async (): Promise<ClinicInfo> => {
    const response = await api.get('/clinics/me')
    return response.data.clinic
  }
}
