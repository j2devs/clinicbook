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
    const response = await api.put('/api/settings/profile', data)
    return response.data.user
  },
  getWorkingHours: async (): Promise<WorkingHour[]> => {
    const response = await api.get('/api/settings/working-hours')
    return response.data.workingHours
  },
  updateWorkingHours: async (workingHours: WorkingHour[]) => {
    const response = await api.put('/api/settings/working-hours', { workingHours })
    return response.data.workingHours
  },
  getBookingSettings: async (): Promise<BookingSettings> => {
    const response = await api.get('/api/settings/booking')
    return response.data.settings
  },
  updateBookingSettings: async (data: Partial<BookingSettings>) => {
    const response = await api.put('/api/settings/booking', data)
    return response.data.settings
  },
  getNotificationSettings: async (): Promise<NotificationSettings> => {
    const response = await api.get('/api/settings/notifications')
    return response.data.settings
  },
  updateNotificationSettings: async (data: Partial<NotificationSettings>) => {
    const response = await api.put('/api/settings/notifications', data)
    return response.data.settings
  },
  getBlockedDates: async (): Promise<any[]> => {
    const response = await api.get('/api/settings/blocked-dates')
    return response.data.blockedDates
  },
  addBlockedDate: async (date: string, reason?: string) => {
    const response = await api.post('/api/settings/blocked-dates', { date, reason })
    return response.data.blockedDate
  },
  deleteBlockedDate: async (id: string) => {
    await api.delete(`/api/settings/blocked-dates/${id}`)
  }
}
