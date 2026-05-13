import { publicApi } from './api'

export interface PublicProfile {
    firstName: string
    lastName: string
    profession: string
    address?: string
    about?: string
    logoUrl?: string
    bookingSettings?: {
        isPublic: boolean
        welcomeMessage?: string
        sessionDuration: number
    }
}

export type AvailabilityMap = Record<string, string[]>

export const bookingService = {
    getProfile: async (slug: string): Promise<PublicProfile> => {
        const response = await publicApi.get(`/public/${slug}/profile`)
        return response.data.profile
    },

    getAvailability: async (slug: string, date?: string, from?: string): Promise<AvailabilityMap> => {
        const response = await publicApi.get(`/public/${slug}/availability`, {
            params: { ...(date ? { date } : {}), ...(from ? { from } : {}) },
        })
        return response.data.availability
    },

    book: async (slug: string, data: {
        guestName: string
        guestPhone: string
        guestEmail?: string
        startTime: string
        notes?: string
    }): Promise<{ id: string; startTime: string; endTime: string; status: string }> => {
        const response = await publicApi.post(`/public/${slug}/book`, data)
        return response.data.appointment
    },
}
