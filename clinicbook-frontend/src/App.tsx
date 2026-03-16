import { useEffect } from 'react'
import Router from './router'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from './store'
import './styles/theme.css'

export default function App() {
    const { checkAuth } = useAuthStore()

    useEffect(() => {
        checkAuth()
    }, [])

    return (
        <>
            <Router />
            <Toaster
                position="top-right"
                toastOptions={{
                    style: {
                        background: 'var(--cb-bg-card)',
                        color: 'var(--cb-text)',
                        border: '1px solid var(--cb-border)',
                    },
                }}
            />
        </>
    )
}