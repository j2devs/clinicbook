import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type Theme = 'light' | 'dark'

interface ThemeStore {
    theme: Theme
    toggleTheme: () => void
    setTheme: (t: Theme) => void
}

function applyTheme(theme: Theme) {
    document.documentElement.setAttribute('data-theme', theme)
}

export const useThemeStore = create<ThemeStore>()(
    persist(
        (set) => ({
            theme: 'light',
            toggleTheme: () =>
                set((state) => {
                    const next = state.theme === 'light' ? 'dark' : 'light'
                    applyTheme(next)
                    return { theme: next }
                }),
            setTheme: (t) => {
                applyTheme(t)
                set({ theme: t })
            },
        }),
        {
            name: 'clinicbook-theme',
            // Store hydrate olunca data-theme attribute'u hemen uygula
            onRehydrateStorage: () => (state) => {
                if (state) applyTheme(state.theme)
            },
        }
    )
)