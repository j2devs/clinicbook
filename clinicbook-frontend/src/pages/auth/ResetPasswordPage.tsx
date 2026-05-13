import { useState, useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authService } from '../../services/auth.service'
import { getErrorMessage } from '@/utils/error'

export default function ResetPasswordPage() {
    const [params] = useSearchParams()
    const token = useMemo(() => params.get('token') ?? '', [params])
    const navigate = useNavigate()

    const [password, setPassword] = useState('')
    const [confirm, setConfirm]   = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState('')
    const [done, setDone] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')

        if (!token) { setError('Geçersiz veya eksik sıfırlama bağlantısı.'); return }
        if (password.length < 8) { setError('Şifre en az 8 karakter olmalı.'); return }
        if (password !== confirm) { setError('Şifreler eşleşmiyor.'); return }

        setIsLoading(true)
        try {
            await authService.resetPassword(token, password)
            setDone(true)
            setTimeout(() => navigate('/login'), 2000)
        } catch (err) {
            setError(getErrorMessage(err))
        } finally {
            setIsLoading(false)
        }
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
                </div>

                <div style={{
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 20, padding: 36,
                    backdropFilter: 'blur(20px)'
                }}>
                    {!done ? (
                        <>
                            <h2 style={{ color: '#fff', fontSize: 20, fontWeight: 600, margin: '0 0 8px' }}>
                                Yeni Şifre Belirle
                            </h2>
                            <p style={{ color: '#94A3B8', fontSize: 14, margin: '0 0 24px' }}>
                                Yeni şifrenizi girin ve onaylayın.
                            </p>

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
                                <div style={{ marginBottom: 16 }}>
                                    <label style={{ display: 'block', color: '#CBD5E1', fontSize: 13, fontWeight: 500, marginBottom: 8 }}>
                                        Yeni Şifre
                                    </label>
                                    <input
                                        type="password" value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="En az 8 karakter" required minLength={8}
                                        style={{
                                            width: '100%', padding: '12px 16px', borderRadius: 10,
                                            border: '1px solid rgba(255,255,255,0.1)',
                                            background: 'rgba(255,255,255,0.07)',
                                            color: '#fff', fontSize: 14, outline: 'none',
                                            boxSizing: 'border-box', fontFamily: 'inherit',
                                        }}
                                    />
                                </div>

                                <div style={{ marginBottom: 24 }}>
                                    <label style={{ display: 'block', color: '#CBD5E1', fontSize: 13, fontWeight: 500, marginBottom: 8 }}>
                                        Şifreyi Tekrarla
                                    </label>
                                    <input
                                        type="password" value={confirm}
                                        onChange={(e) => setConfirm(e.target.value)}
                                        placeholder="Aynı şifre" required minLength={8}
                                        style={{
                                            width: '100%', padding: '12px 16px', borderRadius: 10,
                                            border: '1px solid rgba(255,255,255,0.1)',
                                            background: 'rgba(255,255,255,0.07)',
                                            color: '#fff', fontSize: 14, outline: 'none',
                                            boxSizing: 'border-box', fontFamily: 'inherit',
                                        }}
                                    />
                                </div>

                                <button type="submit" disabled={isLoading}
                                    style={{
                                        width: '100%', padding: '13px',
                                        background: isLoading ? '#4338CA' : 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                                        color: '#fff', border: 'none', borderRadius: 10,
                                        fontSize: 15, fontWeight: 600,
                                        cursor: isLoading ? 'not-allowed' : 'pointer',
                                        fontFamily: 'inherit', opacity: isLoading ? 0.7 : 1
                                    }}>
                                    {isLoading ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
                                </button>
                            </form>
                        </>
                    ) : (
                        <div style={{ textAlign: 'center', padding: '8px 0' }}>
                            <div style={{
                                width: 64, height: 64, borderRadius: '50%',
                                background: 'rgba(16,185,129,0.15)',
                                border: '2px solid rgba(16,185,129,0.4)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                margin: '0 auto 20px', fontSize: 28
                            }}>
                                ✓
                            </div>
                            <h2 style={{ color: '#fff', fontSize: 20, fontWeight: 600, margin: '0 0 12px' }}>
                                Şifre Güncellendi
                            </h2>
                            <p style={{ color: '#94A3B8', fontSize: 14, margin: '0 0 24px', lineHeight: 1.6 }}>
                                Giriş sayfasına yönlendiriliyorsunuz...
                            </p>
                        </div>
                    )}

                    <p style={{ textAlign: 'center', color: '#64748B', fontSize: 14, margin: '24px 0 0' }}>
                        <Link to="/login" style={{ color: '#6366F1', fontWeight: 600, textDecoration: 'none' }}>
                            ← Giriş sayfasına dön
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    )
}
