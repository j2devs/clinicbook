import api from './api'

export interface WorkingHour {
  dayOfWeek: number
  isActive: boolean
  startTime: string
  endTime: string
}

export interface BookingSettings {
  id: string
  sessionDuration: number
  bufferTime: number
  welcomeMessage?: string
  appointmentType: 'physical' | 'online' | 'both'
}

export interface NotificationSettings {
  emailConfirm: boolean
  smsConfirm: boolean
  emailReminder24: boolean
  smsReminder1: boolean
  emailCancel: boolean
  emailNoShow: boolean
}

export const settingsService = {
  getProfile: async () => {
    const response = await api.get('/clinics/me')
    return response.data.clinic
  },
  updateProfile: async (data: any) => {
    const response = await api.put('/settings/profile', data)
    return response.data.user
  },
  uploadLogo: async (file: File) => {
    const formData = new FormData()
    formData.append('logo', file)
    // Varsayılan application/json başlığını geçersiz kılmak için headers içinde belirtiyoruz
    const response = await api.post('/settings/upload-logo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data.logoUrl
  },
  getWorkingHours: async (): Promise<WorkingHour[]> => {
    const response = await api.get('/settings/working-hours')
    return response.data.workingHours
  },
  updateWorkingHours: async (workingHours: WorkingHour[]) => {
    const response = await api.put('/settings/working-hours', { workingHours })
    return response.data.workingHours
  },
  getBookingSettings: async (): Promise<BookingSettings> => {
    const response = await api.get('/settings/booking')
    return response.data.settings
  },
  updateBookingSettings: async (data: Partial<BookingSettings>) => {
    const response = await api.put('/settings/booking', data)
    return response.data.settings
  },
  getNotificationSettings: async (): Promise<NotificationSettings> => {
    const response = await api.get('/settings/notifications')
    return response.data.settings
  },
  updateNotificationSettings: async (data: Partial<NotificationSettings>) => {
    const response = await api.put('/settings/notifications', data)
    return response.data.settings
  },
  getBlockedDates: async (): Promise<any[]> => {
    const response = await api.get('/settings/blocked-dates')
    return response.data.blockedDates
  },
  addBlockedDate: async (date: string, reason?: string) => {
    const response = await api.post('/settings/blocked-dates', { date, reason })
    return response.data.blockedDate
  },
  deleteBlockedDate: async (id: string) => {
    await api.delete(`/settings/blocked-dates/${id}`)
  }
}
