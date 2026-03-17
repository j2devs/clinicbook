import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store'
import { useThemeStore } from '@/store/theme.store'
import {
    LayoutDashboard, Calendar, Users, BarChart2,
    Settings, LogOut, ChevronDown,
} from 'lucide-react'

const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/calendar',  icon: Calendar,         label: 'Takvim' },
    { to: '/patients',  icon: Users,             label: 'Hastalar' },
    { to: '/analytics', icon: BarChart2,         label: 'Analitik' },
    { to: '/settings',  icon: Settings,          label: 'Ayarlar' },
]

const PROFESSION_LABELS: Record<string, string> = {
    physiotherapist: 'Fizyoterapist',
    psychologist:    'Psikolog',
    dentist:         'Diş Hekimi',
    doctor:          'Doktor',
    dietitian:       'Diyetisyen',
    other:           'Uzman',
}

export default function AppLayout() {
    const { user, logout } = useAuthStore()
    const { theme, toggleTheme } = useThemeStore()
    const navigate = useNavigate()
    const [profileOpen, setProfileOpen] = useState(false)

    const handleLogout = async () => {
        setProfileOpen(false)
        await logout()
        navigate('/login')
    }

    const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`
    const professionLabel = PROFESSION_LABELS[user?.profession ?? ''] ?? user?.profession ?? ''

    const getLogoUrl = (url?: string) => {
        if (!url) return null
        if (url.startsWith('http')) return url
        const backendOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace('/api', '')
        return `${backendOrigin}${url}`
    }

    const logoUrl = getLogoUrl(user?.logoUrl)

    return (
        <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--cb-bg)' }}>

            {/* Sidebar */}
            <aside style={{
                width: 220,
                background: 'var(--cb-sidebar-bg)',
                display: 'flex', flexDirection: 'column',
                padding: '28px 0', flexShrink: 0,
                position: 'fixed', top: 0, bottom: 0, left: 0, zIndex: 40,
                borderRight: '1px solid var(--cb-sidebar-border)',
                transition: 'background 0.2s ease',
            }}>

                {/* Logo + Tema Toggle */}
                <div style={{ padding: '0 16px 28px', borderBottom: '1px solid var(--cb-sidebar-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                            width: 36, height: 36, borderRadius: 10,
                            background: 'linear-gradient(135deg, var(--cb-primary), var(--cb-primary-end))',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                        }}>
                            <span style={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>C</span>
                        </div>
                        <span style={{ color: 'var(--cb-sidebar-text-active)', fontWeight: 700, fontSize: 18 }}>ClinicBook</span>
                    </div>

                    {/* Tema Toggle */}
                    <button
                        onClick={toggleTheme}
                        title={theme === 'light' ? 'Koyu temaya geç' : 'Açık temaya geç'}
                        style={{
                            background: 'var(--cb-sidebar-item-active)',
                            border: '1px solid var(--cb-sidebar-border)',
                            borderRadius: 8, width: 30, height: 30,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: 'pointer', flexShrink: 0,
                            fontSize: 14, lineHeight: 1,
                            transition: 'opacity 0.15s',
                        }}
                        onMouseEnter={e => (e.currentTarget.style.opacity = '0.7')}
                        onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
                    >
                        {theme === 'light' ? '🌙' : '☀️'}
                    </button>
                </div>

                {/* Nav */}
                <nav style={{ flex: 1, padding: '16px 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {navItems.map(({ to, icon: Icon, label }) => (
                        <NavLink key={to} to={to} style={({ isActive }) => ({
                            display: 'flex', alignItems: 'center', gap: 12,
                            padding: '10px 14px', borderRadius: 8, cursor: 'pointer',
                            textDecoration: 'none',
                            background: isActive ? 'var(--cb-sidebar-item-active)' : 'transparent',
                            color: isActive ? 'var(--cb-sidebar-text-active)' : 'var(--cb-sidebar-text)',
                            transition: 'all 0.15s',
                            fontSize: 14, fontWeight: isActive ? 600 : 400,
                        })}
                                 onMouseEnter={e => { if (!(e.currentTarget as HTMLAnchorElement).classList.contains('active')) (e.currentTarget as HTMLAnchorElement).style.background = 'var(--cb-sidebar-item-hover)' }}
                                 onMouseLeave={e => { if (!(e.currentTarget as HTMLAnchorElement).classList.contains('active')) (e.currentTarget as HTMLAnchorElement).style.background = 'transparent' }}
                        >
                            <Icon size={18} />
                            {label}
                        </NavLink>
                    ))}
                </nav>

                {/* User — tıklanabilir, dropdown açar */}
                <div style={{ padding: '12px 10px', borderTop: '1px solid var(--cb-sidebar-border)', position: 'relative' }}>
                    <button
                        onClick={() => setProfileOpen(p => !p)}
                        style={{
                            width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                            padding: '8px 12px', borderRadius: 8, cursor: 'pointer',
                            background: profileOpen ? 'var(--cb-sidebar-item-active)' : 'transparent',
                            border: 'none', transition: 'background 0.15s',
                        }}
                        onMouseEnter={e => { if (!profileOpen) (e.currentTarget as HTMLButtonElement).style.background = 'var(--cb-sidebar-item-hover)' }}
                        onMouseLeave={e => { if (!profileOpen) (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
                    >
                        <div style={{
                            width: 32, height: 32, borderRadius: '50%',
                            background: logoUrl ? '#fff' : 'linear-gradient(135deg, #6366F1, #EC4899)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                            overflow: 'hidden', border: logoUrl ? '1px solid var(--cb-sidebar-border)' : 'none'
                        }}>
                            {logoUrl ? (
                                <img src={logoUrl} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                                <span style={{ color: '#fff', fontSize: 12, fontWeight: 600 }}>{initials}</span>
                            )}
                        </div>
                        <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                            <div style={{ color: 'var(--cb-sidebar-text-active)', fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {user?.firstName} {user?.lastName}
                            </div>
                            <div style={{ color: 'var(--cb-sidebar-text)', fontSize: 11 }}>{professionLabel}</div>
                        </div>
                        <ChevronDown size={14} color="var(--cb-sidebar-text)"
                                     style={{ transform: profileOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s', flexShrink: 0 }}
                        />
                    </button>

                    {/* Dropdown */}
                    {profileOpen && (
                        <div style={{
                            position: 'absolute', bottom: '100%', left: 10, right: 10,
                            background: 'var(--cb-bg-card)', borderRadius: 10,
                            border: '1px solid var(--cb-border)',
                            boxShadow: 'var(--cb-shadow-md)', overflow: 'hidden', marginBottom: 4,
                        }}>
                            <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--cb-border)' }}>
                                <div style={{ fontSize: 12, color: 'var(--cb-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {user?.email}
                                </div>
                            </div>
                            <button
                                onClick={() => { setProfileOpen(false); navigate('/settings') }}
                                style={{ width: '100%', padding: '10px 14px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: 13, color: 'var(--cb-text)', display: 'flex', alignItems: 'center', gap: 8 }}
                                onMouseEnter={e => (e.currentTarget.style.background = 'var(--cb-bg-hover)')}
                                onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                            >
                                <Settings size={14} /> Profil Ayarları
                            </button>
                            <button
                                onClick={handleLogout}
                                style={{ width: '100%', padding: '10px 14px', background: 'none', border: 'none', borderTop: '1px solid var(--cb-border)', cursor: 'pointer', textAlign: 'left', fontSize: 13, color: 'var(--cb-red)', display: 'flex', alignItems: 'center', gap: 8 }}
                                onMouseEnter={e => (e.currentTarget.style.background = 'var(--cb-red-bg)')}
                                onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                            >
                                <LogOut size={14} /> Çıkış Yap
                            </button>
                        </div>
                    )}
                </div>
            </aside>

            {/* Main */}
            <main style={{ flex: 1, marginLeft: 220, minHeight: '100vh', background: 'var(--cb-bg)', transition: 'background 0.2s ease' }}>
                <Outlet />
            </main>
        </div>
    )
}