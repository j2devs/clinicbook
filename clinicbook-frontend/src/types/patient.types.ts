export interface Patient {
    id: string
    userId: string
    firstName: string
    lastName: string
    phone: string
    email?: string
    notes?: string
    createdAt: string
    _count?: {
        appointments: number
    }
    appointments?: {
        id: string
        startTime: string
        endTime: string
        status: string
    }[]
}

export interface CreatePatientRequest {
    firstName: string
    lastName: string
    phone: string
    email?: string
    notes?: string
}