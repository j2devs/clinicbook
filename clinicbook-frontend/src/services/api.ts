import axios, { type AxiosRequestConfig } from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

// ─── Token Storage ─────────────────────────────────────────────────────────────
const ACCESS_KEY  = 'accessToken'
const REFRESH_KEY = 'refreshToken'

export const tokenStorage = {
    getAccess:  () => localStorage.getItem(ACCESS_KEY),
    getRefresh: () => localStorage.getItem(REFRESH_KEY),
    set: (access: string, refresh?: string) => {
        localStorage.setItem(ACCESS_KEY, access)
        if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
    },
    clear: () => {
        localStorage.removeItem(ACCESS_KEY)
        localStorage.removeItem(REFRESH_KEY)
    },
}

// ─── Axios Instances ──────────────────────────────────────────────────────────
const api = axios.create({
    baseURL: BASE_URL,
    headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
    const token = tokenStorage.getAccess()
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

// ─── Refresh logic ────────────────────────────────────────────────────────────
// Concurrent 401'lerde tek refresh isteği yapılır; diğerleri promise'i bekler.
let refreshPromise: Promise<string | null> | null = null

async function performRefresh(): Promise<string | null> {
    const refreshToken = tokenStorage.getRefresh()
    if (!refreshToken) return null
    try {
        const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken })
        tokenStorage.set(data.accessToken, data.refreshToken)
        return data.accessToken
    } catch {
        tokenStorage.clear()
        return null
    }
}

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const original = error.config as AxiosRequestConfig & { _retry?: boolean }
        const url = original?.url ?? ''
        const isAuthRoute = url.includes('/auth/login')
            || url.includes('/auth/register')
            || url.includes('/auth/refresh')
            || url.includes('/auth/forgot-password')
            || url.includes('/auth/reset-password')

        if (error.response?.status === 401 && !isAuthRoute && !original?._retry) {
            original._retry = true

            // Tek bir refresh isteği paylaşılır
            refreshPromise = refreshPromise ?? performRefresh()
            const newAccess = await refreshPromise
            refreshPromise = null

            if (newAccess && original) {
                original.headers = { ...(original.headers ?? {}), Authorization: `Bearer ${newAccess}` }
                return api(original)
            }

            // Refresh başarısız → çıkış
            tokenStorage.clear()
            window.dispatchEvent(new Event('auth:logout'))
            if (!window.location.pathname.includes('/login')) {
                window.location.href = '/login'
            }
        }
        return Promise.reject(error)
    }
)

// Public endpoint'ler için (token göndermeye gerek yok)
export const publicApi = axios.create({
    baseURL: BASE_URL,
    headers: { 'Content-Type': 'application/json' },
})

export default api
