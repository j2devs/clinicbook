import api, { tokenStorage } from './api'
import type { LoginRequest, RegisterRequest, AuthResponse, User } from '../types'

export const authService = {
    login: async (data: LoginRequest): Promise<AuthResponse> => {
        const response = await api.post('/auth/login', data)
        return response.data
    },

    register: async (data: RegisterRequest): Promise<AuthResponse> => {
        const response = await api.post('/auth/register', data)
        return response.data
    },

    logout: async (): Promise<void> => {
        const refreshToken = tokenStorage.getRefresh()
        await api.post('/auth/logout', { refreshToken })
        tokenStorage.clear()
    },

    forgotPassword: async (email: string): Promise<void> => {
        await api.post('/auth/forgot-password', { email })
    },

    resetPassword: async (token: string, password: string): Promise<void> => {
        await api.post('/auth/reset-password', { token, password })
    },

    me: async (): Promise<User> => {
        const response = await api.get('/auth/me')
        return response.data.user
    },
}
