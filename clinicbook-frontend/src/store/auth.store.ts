import { create } from 'zustand'
import { authService } from '@/services/auth.service'
import { getErrorMessage } from '@/utils/error'
import type { User, LoginRequest, RegisterRequest } from '@/types'

interface AuthState {
    user: User | null
    isAuthenticated: boolean
    isLoading: boolean
    error: string | null

    login: (data: LoginRequest) => Promise<void>
    register: (data: RegisterRequest) => Promise<void>
    logout: () => Promise<void>
    checkAuth: () => Promise<void>
    clearError: () => void
}

export const useAuthStore = create<AuthState>((set) => {
    // api.ts'in 401 interceptor'ından gelen event'i dinle
    window.addEventListener('auth:logout', () => {
        set({ user: null, isAuthenticated: false })
    })

    const token = localStorage.getItem('accessToken')

    return {
        user: null,
        isAuthenticated: !!token,
        isLoading: false,
        error: null,

        checkAuth: async () => {
            const token = localStorage.getItem('accessToken')
            if (!token) {
                set({ isAuthenticated: false, user: null })
                return
            }
            
            try {
                // Backend'den mevcut kullanıcıyı çekip doğrula
                const user = await authService.me()
                set({ user, isAuthenticated: true })
            } catch (err) {
                localStorage.removeItem('accessToken')
                set({ isAuthenticated: false, user: null })
            }
        },

        login: async (data) => {
            set({ isLoading: true, error: null })
            try {
                const response = await authService.login(data)
                localStorage.setItem('accessToken', response.accessToken)
                set({ user: response.user, isAuthenticated: true, isLoading: false })
            } catch (err) {
                set({ error: getErrorMessage(err), isLoading: false })
            }
        },

        register: async (data) => {
            set({ isLoading: true, error: null })
            try {
                const response = await authService.register(data)
                localStorage.setItem('accessToken', response.accessToken)
                set({ user: response.user, isAuthenticated: true, isLoading: false })
            } catch (err) {
                set({ error: getErrorMessage(err), isLoading: false })
            }
        },

        logout: async () => {
            try {
                await authService.logout()
            } catch {
                // Backend erişilemese bile local'i temizle
            }
            localStorage.removeItem('accessToken')
            set({ user: null, isAuthenticated: false })
        },

        clearError: () => set({ error: null }),
    }
})