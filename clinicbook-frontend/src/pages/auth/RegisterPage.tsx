import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store'
import type { Profession } from '../../types'

const professions: { value: Profession; label: string }[] = [
    { value: 'physiotherapist', label: 'Fizyoterapist' },
    { value: 'psychologist',    label: 'Psikolog' },
    { value: 'dentist',         label: 'Diş Hekimi' },
    { value: 'doctor',          label: 'Doktor' },
    { value: 'dietitian',       label: 'Diyetisyen' },
    { value: 'other',           label: 'Diğer' },
]

export default function RegisterPage() {
    const [form, setForm] = useState({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        profession: '' as Profession,
    })
    const [showPassword, setShowPassword] = useState(false)

    const { register, isLoading, error, clearError } = useAuthStore()
    const navigate = useNavigate()

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        clearError()
        await register(form)
        const isAuth = useAuthStore.getState().isAuthenticated
        if (isAuth) navigate('/dashboard')
    }

    const inputStyle: React.CSSProperties = {
        width: '100%', padding: '12px 16px', borderRadius: 10,
        border: '1px solid rgba(255,255,255,0.1)',
        background: 'rgba(255,255,255,0.07)',
        color: '#fff', fontSize: 14, outline: 'none',
        boxSizing: 'border-box', fontFamily: 'inherit',
        transition: 'border-color 0.2s'
    }

    const labelStyle: React.CSSProperties = {
        display: 'block', color: '#CBD5E1',
        fontSize: 13, fontWeight: 500, marginBottom: 8
    }

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #0F172A 0%, #1E1B4B 50%, #0F172A 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: "'Outfit', sans-serif", padding: 16
        }}>
            <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

            <div style={{ width: '100%', maxWidth: 460 }}>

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
                        Dakikalar içinde kliniğinizi kurun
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
                        Hesap Oluştur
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

                        {/* Ad Soyad */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                            <div>
                                <label style={labelStyle}>Ad</label>
                                <input
                                    name="firstName" type="text" value={form.firstName}
                                    onChange={handleChange} placeholder="Ahmet" required
                                    style={inputStyle}
                                    onFocus={(e) => e.target.style.borderColor = '#6366F1'}
                                    onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                                />
                            </div>
                            <div>
                                <label style={labelStyle}>Soyad</label>
                                <input
                                    name="lastName" type="text" value={form.lastName}
                                    onChange={handleChange} placeholder="Yılmaz" required
                                    style={inputStyle}
                                    onFocus={(e) => e.target.style.borderColor = '#6366F1'}
                                    onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                                />
                            </div>
                        </div>

                        {/* Meslek */}
                        <div style={{ marginBottom: 16 }}>
                            <label style={labelStyle}>Meslek</label>
                            <select
                                name="profession" value={form.profession}
                                onChange={handleChange} required
                                style={{ ...inputStyle, cursor: 'pointer' }}
                                onFocus={(e) => e.target.style.borderColor = '#6366F1'}
                                onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                            >
                                <option value="" disabled style={{ background: '#1E293B' }}>Meslek seçin</option>
                                {professions.map(p => (
                                    <option key={p.value} value={p.value} style={{ background: '#1E293B' }}>
                                        {p.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Email */}
                        <div style={{ marginBottom: 16 }}>
                            <label style={labelStyle}>E-posta</label>
                            <input
                                name="email" type="email" value={form.email}
                                onChange={handleChange} placeholder="doktor@email.com" required
                                style={inputStyle}
                                onFocus={(e) => e.target.style.borderColor = '#6366F1'}
                                onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                            />
                        </div>

                        {/* Şifre */}
                        <div style={{ marginBottom: 24 }}>
                            <label style={labelStyle}>Şifre</label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    name="password" type={showPassword ? 'text' : 'password'}
                                    value={form.password} onChange={handleChange}
                                    placeholder="En az 8 karakter" required minLength={8}
                                    style={{ ...inputStyle, paddingRight: 48 }}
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

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            style={{
                                width: '100%', padding: '13px',
                                background: isLoading ? '#4338CA' : 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                                color: '#fff', border: 'none', borderRadius: 10,
                                fontSize: 15, fontWeight: 600, cursor: isLoading ? 'not-allowed' : 'pointer',
                                fontFamily: 'inherit', opacity: isLoading ? 0.7 : 1
                            }}
                        >
                            {isLoading ? 'Hesap oluşturuluyor...' : 'Kayıt Ol'}
                        </button>
                    </form>

                    {/* Login Link */}
                    <p style={{ textAlign: 'center', color: '#64748B', fontSize: 14, margin: '24px 0 0' }}>
                        Zaten hesabınız var mı?{' '}
                        <Link to="/login" style={{ color: '#6366F1', fontWeight: 600, textDecoration: 'none' }}>
                            Giriş Yap
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    )
}