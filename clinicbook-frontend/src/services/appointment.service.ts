import api from './api'
import type { Appointment, CreateAppointmentRequest, UpdateAppointmentRequest } from '../types'

export const appointmentService = {
    getAll: async (startDate?: string, endDate?: string): Promise<Appointment[]> => {
        const response = await api.get('/appointments', {
            params: { startDate, endDate }
        })
        return response.data.appointments
    },

    create: async (data: CreateAppointmentRequest): Promise<Appointment> => {
        const response = await api.post('/appointments', data)
        return response.data.appointment
    },

    update: async (id: string, data: UpdateAppointmentRequest): Promise<Appointment> => {
        const response = await api.put(`/appointments/${id}`, data)
        return response.data.appointment
    },

    delete: async (id: string): Promise<void> => {
        await api.delete(`/appointments/${id}`)
    },

    updateStatus: async (id: string, status: string): Promise<Appointment> => {
        const response = await api.patch(`/appointments/${id}/status`, { status })
        return response.data.appointment
    },
}