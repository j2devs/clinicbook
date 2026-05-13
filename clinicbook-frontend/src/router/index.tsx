import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store'

// Auth Pages
import LoginPage from '@/pages/auth/LoginPage'
import RegisterPage from '@/pages/auth/RegisterPage'
import ForgotPasswordPage from '@/pages/auth/ForgotPasswordPage'
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage'

// App Pages
import DashboardPage from '@/pages/dashboard/DashboardPage'
import CalendarPage from '@/pages/calendar/CalendarPage'
import PatientsPage from '@/pages/patients/PatientsPage'
import SettingsPage from '@/pages/settings/SettingsPage'
import AnalyticsPage from '@/pages/analytics/AnalyticsPage'

// Public
import BookingPage from '@/pages/booking/BookingPage'

// Layout
import AppLayout from '@/components/layout/AppLayout'

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
    return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

const GuestRoute = ({ children }: { children: React.ReactNode }) => {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
    return !isAuthenticated ? <>{children}</> : <Navigate to="/dashboard" replace />
}

export default function Router() {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

    return (
        <BrowserRouter>
            <Routes>

                {/* Public — Booking */}
                <Route path="/booking/:slug" element={<BookingPage />} />

                {/* Guest — Auth */}
                <Route path="/login" element={
                    <GuestRoute><LoginPage /></GuestRoute>
                } />
                <Route path="/register" element={
                    <GuestRoute><RegisterPage /></GuestRoute>
                } />
                <Route path="/forgot-password" element={
                    <GuestRoute><ForgotPasswordPage /></GuestRoute>
                } />
                <Route path="/reset-password" element={
                    <GuestRoute><ResetPasswordPage /></GuestRoute>
                } />

                {/* Protected — App */}
                <Route path="/" element={
                    <ProtectedRoute><AppLayout /></ProtectedRoute>
                }>
                    <Route index element={<Navigate to="/dashboard" replace />} />
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="calendar" element={<CalendarPage />} />
                    <Route path="patients" element={<PatientsPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                    <Route path="analytics" element={<AnalyticsPage />} />
                </Route>

                {/* 404 — auth durumuna göre yönlendir, sonsuz döngü yok */}
                <Route path="*" element={
                    <Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />
                } />

            </Routes>
        </BrowserRouter>
    )
}