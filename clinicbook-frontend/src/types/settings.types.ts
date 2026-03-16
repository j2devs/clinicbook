export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6

export interface WorkingHour {
    id: string
    userId: string
    dayOfWeek: DayOfWeek
    startTime: string   // "09:00"
    endTime: string     // "18:00"
    isActive: boolean
}

export interface BlockedDate {
    id: string
    userId: string
    date: string        // "2026-03-15"
    reason?: string
}

export interface UpdateWorkingHoursRequest {
    workingHours: Omit<WorkingHour, 'id' | 'userId'>[]
}