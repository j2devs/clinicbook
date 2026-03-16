import api from './api'
import type { Patient, CreatePatientRequest } from '../types'

export const patientService = {
    getAll: async (search?: string): Promise<Patient[]> => {
        const response = await api.get('/patients', { params: { search } })
        return response.data.patients
    },

    getById: async (id: string): Promise<Patient> => {
        const response = await api.get(`/patients/${id}`)
        return response.data.patient
    },

    create: async (data: CreatePatientRequest): Promise<Patient> => {
        const response = await api.post('/patients', data)
        return response.data.patient
    },

    update: async (id: string, data: Partial<CreatePatientRequest>): Promise<Patient> => {
        const response = await api.put(`/patients/${id}`, data)
        return response.data.patient
    },

    delete: async (id: string): Promise<void> => {
        await api.delete(`/patients/${id}`)
    },
}