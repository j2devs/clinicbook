import { create } from 'zustand'
import { appointmentService } from '@/services/appointment.service'
import { getErrorMessage } from '@/utils/error'
import type { Appointment, CreateAppointmentRequest, UpdateAppointmentRequest } from '@/types'

interface AppointmentState {
    appointments: Appointment[]
    isLoading: boolean
    error: string | null

    fetchAppointments: (startDate?: string, endDate?: string) => Promise<void>
    createAppointment: (data: CreateAppointmentRequest) => Promise<void>
    updateAppointment: (id: string, data: UpdateAppointmentRequest) => Promise<void>
    deleteAppointment: (id: string) => Promise<void>
    updateStatus: (id: string, status: string) => Promise<void>
    clearError: () => void
}

export const useAppointmentStore = create<AppointmentState>((set) => ({
    appointments: [],
    isLoading: false,
    error: null,

    fetchAppointments: async (startDate, endDate) => {
        set({ isLoading: true, error: null })
        try {
            const appointments = await appointmentService.getAll(startDate, endDate)
            set({ appointments, isLoading: false })
        } catch (err) {
            set({ error: getErrorMessage(err), isLoading: false })
        }
    },

    createAppointment: async (data) => {
        set({ isLoading: true, error: null })
        try {
            const appointment = await appointmentService.create(data)
            set((state) => ({
                appointments: [...state.appointments, appointment],
                isLoading: false,
            }))
        } catch (err) {
            set({ error: getErrorMessage(err), isLoading: false })
        }
    },

    updateAppointment: async (id, data) => {
        set({ isLoading: true, error: null })
        try {
            const updated = await appointmentService.update(id, data)
            set((state) => ({
                appointments: state.appointments.map((a) => (a.id === id ? updated : a)),
                isLoading: false,
            }))
        } catch (err) {
            set({ error: getErrorMessage(err), isLoading: false })
        }
    },

    deleteAppointment: async (id) => {
        set({ isLoading: true, error: null })
        try {
            await appointmentService.delete(id)
            set((state) => ({
                appointments: state.appointments.filter((a) => a.id !== id),
                isLoading: false,
            }))
        } catch (err) {
            set({ error: getErrorMessage(err), isLoading: false })
        }
    },

    // isLoading eklendi (önceden eksikti)
    updateStatus: async (id, status) => {
        set({ isLoading: true, error: null })
        try {
            const updated = await appointmentService.updateStatus(id, status)
            set((state) => ({
                appointments: state.appointments.map((a) => (a.id === id ? updated : a)),
                isLoading: false,
            }))
        } catch (err) {
            set({ error: getErrorMessage(err), isLoading: false })
        }
    },

    clearError: () => set({ error: null }),
}))