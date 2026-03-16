import { publicApi } from './api'
import type { User } from '@/types'

export const bookingService = {
    getProfile: async (slug: string): Promise<User> => {
        const response = await publicApi.get(`/public/${slug}/profile`)
        return response.data
    },

    getAvailability: async (slug: string, date: string): Promise<string[]> => {
        const response = await publicApi.get(`/public/${slug}/availability`, {
            params: { date }
        })
        return response.data
    },

    book: async (slug: string, data: {
        name: string
        phone: string
        email?: string
        date: string
        time: string
        notes?: string
    }): Promise<void> => {
        await publicApi.post(`/public/${slug}/book`, data)
    },
}