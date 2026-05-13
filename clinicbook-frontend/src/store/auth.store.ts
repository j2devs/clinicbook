import { create } from 'zustand'
import { authService } from '@/services/auth.service'
import { tokenStorage } from '@/services/api'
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

    return {
        user: null,
        isAuthenticated: !!tokenStorage.getAccess(),
        isLoading: false,
        error: null,

        checkAuth: async () => {
            if (!tokenStorage.getAccess()) {
                set({ isAuthenticated: false, user: null })
                return
            }
            try {
                const user = await authService.me()
                set({ user, isAuthenticated: true })
            } catch {
                tokenStorage.clear()
                set({ isAuthenticated: false, user: null })
            }
        },

        login: async (data) => {
            set({ isLoading: true, error: null })
            try {
                const response = await authService.login(data)
                tokenStorage.set(response.accessToken, response.refreshToken)
                set({ user: response.user, isAuthenticated: true, isLoading: false })
            } catch (err) {
                set({ error: getErrorMessage(err), isLoading: false })
            }
        },

        register: async (data) => {
            set({ isLoading: true, error: null })
            try {
                const response = await authService.register(data)
                tokenStorage.set(response.accessToken, response.refreshToken)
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
            tokenStorage.clear()
            set({ user: null, isAuthenticated: false })
        },

        clearError: () => set({ error: null }),
    }
})
