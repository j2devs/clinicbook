import { create } from 'zustand'
import { patientService } from '@/services/patient.service'
import { getErrorMessage } from '@/utils/error'
import type { Patient, CreatePatientRequest } from '@/types'

interface PatientState {
    patients: Patient[]
    isLoading: boolean
    error: string | null

    fetchPatients: (search?: string) => Promise<void>
    createPatient: (data: CreatePatientRequest) => Promise<Patient>
    updatePatient: (id: string, data: Partial<CreatePatientRequest>) => Promise<void>
    deletePatient: (id: string) => Promise<void>
    clearError: () => void
}

export const usePatientStore = create<PatientState>((set) => ({
    patients: [],
    isLoading: false,
    error: null,

    fetchPatients: async (search) => {
        set({ isLoading: true, error: null })
        try {
            const patients = await patientService.getAll(search)
            set({ patients, isLoading: false })
        } catch (err) {
            set({ error: getErrorMessage(err), isLoading: false })
        }
    },

    createPatient: async (data) => {
        set({ isLoading: true, error: null })
        try {
            const patient = await patientService.create(data)
            set((state) => ({
                patients: [...state.patients, patient],
                isLoading: false,
            }))
            return patient
        } catch (err) {
            set({ error: getErrorMessage(err), isLoading: false })
            throw err
        }
    },

    updatePatient: async (id, data) => {
        set({ isLoading: true, error: null })
        try {
            const updated = await patientService.update(id, data)
            set((state) => ({
                patients: state.patients.map((p) => (p.id === id ? updated : p)),
                isLoading: false,
            }))
        } catch (err) {
            set({ error: getErrorMessage(err), isLoading: false })
        }
    },

    deletePatient: async (id) => {
        set({ isLoading: true, error: null })
        try {
            await patientService.delete(id)
            set((state) => ({
                patients: state.patients.filter((p) => p.id !== id),
                isLoading: false,
            }))
        } catch (err) {
            set({ error: getErrorMessage(err), isLoading: false })
        }
    },

    clearError: () => set({ error: null }),
}))