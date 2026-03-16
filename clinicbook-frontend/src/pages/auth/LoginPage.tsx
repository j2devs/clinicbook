import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store'

export default function LoginPage() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)

    const { login, isLoading, error, clearError } = useAuthStore()
    const navigate = useNavigate()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        clearError()
        await login({ email, password })
        const isAuth = useAuthStore.getState().isAuthenticated
        if (isAuth) navigate('/dashboard')
    }

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #0F172A 0%, #1E1B4B 50%, #0F172A 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: "'Outfit', sans-serif", padding: 16
        }}>
            <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

            <div style={{ width: '100%', maxWidth: 420 }}>

                {/* Logo */}
                <div style={{ textAlign: 'center', marginBottom: 40 }}>
                    <div style={{
                        width: 52, height: 52, borderRadius: 16,
                        background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 16px'
                    }}>
                        <span style={{ color: '#fff', fontWeight: 700, fontSize: 24 }}>C</span>
                    </div>
                    <h1 style={{ color: '#fff', fontSize: 28, fontWeight: 700, margin: 0 }}>ClinicBook</h1>
                    <p style={{ color: '#94A3B8', fontSize: 14, margin: '8px 0 0' }}>
                        Klinik yönetim panelinize hoş geldiniz
                    </p>
                </div>

                {/* Card */}
                <div style={{
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 20, padding: 36,
                    backdropFilter: 'blur(20px)'
                }}>
                    <h2 style={{ color: '#fff', fontSize: 20, fontWeight: 600, margin: '0 0 24px' }}>
                        Giriş Yap
                    </h2>

                    {/* Error */}
                    {error && (
                        <div style={{
                            background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)',
                            borderRadius: 10, padding: '12px 16px', marginBottom: 20,
                            color: '#FCA5A5', fontSize: 14
                        }}>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>

                        {/* Email */}
                        <div style={{ marginBottom: 16 }}>
                            <label style={{ display: 'block', color: '#CBD5E1', fontSize: 13, fontWeight: 500, marginBottom: 8 }}>
                                E-posta
                            </label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="doktor@email.com"
                                required
                                style={{
                                    width: '100%', padding: '12px 16px', borderRadius: 10,
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    background: 'rgba(255,255,255,0.07)',
                                    color: '#fff', fontSize: 14, outline: 'none',
                                    boxSizing: 'border-box', fontFamily: 'inherit',
                                    transition: 'border-color 0.2s'
                                }}
                                onFocus={(e) => e.target.style.borderColor = '#6366F1'}
                                onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                            />
                        </div>

                        {/* Password */}
                        <div style={{ marginBottom: 12 }}>
                            <label style={{ display: 'block', color: '#CBD5E1', fontSize: 13, fontWeight: 500, marginBottom: 8 }}>
                                Şifre
                            </label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    required
                                    style={{
                                        width: '100%', padding: '12px 48px 12px 16px', borderRadius: 10,
                                        border: '1px solid rgba(255,255,255,0.1)',
                                        background: 'rgba(255,255,255,0.07)',
                                        color: '#fff', fontSize: 14, outline: 'none',
                                        boxSizing: 'border-box', fontFamily: 'inherit',
                                        transition: 'border-color 0.2s'
                                    }}
                                    onFocus={(e) => e.target.style.borderColor = '#6366F1'}
                                    onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    style={{
                                        position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                                        background: 'none', border: 'none', cursor: 'pointer',
                                        color: '#64748B', fontSize: 18, padding: 0, lineHeight: 1
                                    }}
                                >
                                    {showPassword ? '🙈' : '👁️'}
                                </button>
                            </div>
                        </div>

                        {/* Forgot Password */}
                        <div style={{ textAlign: 'right', marginBottom: 24 }}>
                            <Link to="/forgot-password" style={{ color: '#6366F1', fontSize: 13, textDecoration: 'none' }}>
                                Şifremi unuttum
                            </Link>
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            style={{
                                width: '100%', padding: '13px',
                                background: isLoading ? '#4338CA' : 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                                color: '#fff', border: 'none', borderRadius: 10,
                                fontSize: 15, fontWeight: 600, cursor: isLoading ? 'not-allowed' : 'pointer',
                                fontFamily: 'inherit', transition: 'opacity 0.2s',
                                opacity: isLoading ? 0.7 : 1
                            }}
                        >
                            {isLoading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
                        </button>
                    </form>

                    {/* Register Link */}
                    <p style={{ textAlign: 'center', color: '#64748B', fontSize: 14, margin: '24px 0 0' }}>
                        Hesabınız yok mu?{' '}
                        <Link to="/register" style={{ color: '#6366F1', fontWeight: 600, textDecoration: 'none' }}>
                            Kayıt Ol
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    )
}