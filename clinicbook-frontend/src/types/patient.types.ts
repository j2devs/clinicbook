export interface Patient {
    id: string
    userId: string
    name: string
    phone: string
    email?: string
    notes?: string
    createdAt: string
}

export interface CreatePatientRequest {
    name: string
    phone: string
    email?: string
    notes?: string
}