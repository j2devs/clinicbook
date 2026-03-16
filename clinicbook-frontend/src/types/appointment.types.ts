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
    patientId: string
    patientName: string
    patientPhone: string
    patientEmail?: string
    startTime: string
    endTime: string
    status: AppointmentStatus
    notes?: string
    recurrence: RecurrenceType
    createdAt: string
}

export interface CreateAppointmentRequest {
    patientId: string
    startTime: string
    endTime: string
    notes?: string
    recurrence: RecurrenceType
}

export interface UpdateAppointmentRequest {
    startTime?: string
    endTime?: string
    notes?: string
    status?: AppointmentStatus
}