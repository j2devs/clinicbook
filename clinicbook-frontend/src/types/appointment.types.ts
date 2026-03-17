export type AppointmentStatus =
    | 'pending'
    | 'confirmed'
    | 'cancelled'
    | 'completed'
    | 'no_show'

export type RecurrenceType = 'none' | 'weekly' | 'biweekly'

export interface Appointment {
    id: string
    userId: string
    patientId: string | null
    patient?: {
        id: string
        firstName: string
        lastName: string
        phone: string
    }
    guestName?: string
    guestPhone?: string
    guestEmail?: string
    startTime: string
    endTime: string
    status: AppointmentStatus
    notes?: string
    recurrence: RecurrenceType
    createdAt: string
}

export interface CreateAppointmentRequest {
    patientId?: string
    guestName?: string
    guestPhone?: string
    guestEmail?: string
    startTime: string
    endTime: string
    notes?: string
    recurrence: RecurrenceType
    status?: AppointmentStatus
}

export interface UpdateAppointmentRequest {
    patientId?: string
    guestName?: string
    guestPhone?: string
    guestEmail?: string
    startTime?: string
    endTime?: string
    notes?: string
    status?: AppointmentStatus
}