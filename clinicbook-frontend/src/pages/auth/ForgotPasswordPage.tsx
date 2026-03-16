import { useState } from 'react'
import { Link } from 'react-router-dom'
import { authService } from '../../services/auth.service'
import { getErrorMessage } from '@/utils/error'

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [sent, setSent] = useState(false)
    const [error, setError] = useState('')

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)
        setError('')
        try {
            await authService.forgotPassword(email)
            setSent(true)
        } catch (err: any) {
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
                </div>

                {/* Card */}
                <div style={{
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 20, padding: 36,
                    backdropFilter: 'blur(20px)'
                }}>

                    {!sent ? (
                        <>
                            <div style={{ marginBottom: 24 }}>
                                <h2 style={{ color: '#fff', fontSize: 20, fontWeight: 600, margin: '0 0 8px' }}>
                                    Şifremi Unuttum
                                </h2>
                                <p style={{ color: '#94A3B8', fontSize: 14, margin: 0 }}>
                                    E-posta adresinizi girin, sıfırlama bağlantısı gönderelim.
                                </p>
                            </div>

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
                                <div style={{ marginBottom: 24 }}>
                                    <label style={{
                                        display: 'block', color: '#CBD5E1',
                                        fontSize: 13, fontWeight: 500, marginBottom: 8
                                    }}>
                                        E-posta
                                    </label>
                                    <input
                                        type="email" value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="doktor@email.com" required
                                        style={{
                                            width: '100%', padding: '12px 16px', borderRadius: 10,
                                            border: '1px solid rgba(255,255,255,0.1)',
                                            background: 'rgba(255,255,255,0.07)',
                                            color: '#fff', fontSize: 14, outline: 'none',
                                            boxSizing: 'border-box', fontFamily: 'inherit',
                                        }}
                                        onFocus={(e) => e.target.style.borderColor = '#6366F1'}
                                        onBlur={(e) => e.target.style.borderColor = 'rgba(255,255,255,0.1)'}
                                    />
                                </div>

                                <button
                                    type="submit" disabled={isLoading}
                                    style={{
                                        width: '100%', padding: '13px',
                                        background: isLoading ? '#4338CA' : 'linear-gradient(135deg, #6366F1, #8B5CF6)',
                                        color: '#fff', border: 'none', borderRadius: 10,
                                        fontSize: 15, fontWeight: 600,
                                        cursor: isLoading ? 'not-allowed' : 'pointer',
                                        fontFamily: 'inherit', opacity: isLoading ? 0.7 : 1
                                    }}
                                >
                                    {isLoading ? 'Gönderiliyor...' : 'Sıfırlama Linki Gönder'}
                                </button>
                            </form>
                        </>
                    ) : (
                        /* Başarı durumu */
                        <div style={{ textAlign: 'center', padding: '8px 0' }}>
                            <div style={{
                                width: 64, height: 64, borderRadius: '50%',
                                background: 'rgba(16,185,129,0.15)',
                                border: '2px solid rgba(16,185,129,0.4)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                margin: '0 auto 20px', fontSize: 28
                            }}>
                                ✉️
                            </div>
                            <h2 style={{ color: '#fff', fontSize: 20, fontWeight: 600, margin: '0 0 12px' }}>
                                E-posta Gönderildi!
                            </h2>
                            <p style={{ color: '#94A3B8', fontSize: 14, margin: '0 0 28px', lineHeight: 1.6 }}>
                                <strong style={{ color: '#CBD5E1' }}>{email}</strong> adresine
                                şifre sıfırlama bağlantısı gönderdik.
                                Gelen kutunuzu kontrol edin.
                            </p>
                            <button
                                onClick={() => setSent(false)}
                                style={{
                                    background: 'none', border: '1px solid rgba(255,255,255,0.15)',
                                    color: '#94A3B8', borderRadius: 10, padding: '10px 20px',
                                    cursor: 'pointer', fontSize: 13, fontFamily: 'inherit'
                                }}
                            >
                                Farklı e-posta dene
                            </button>
                        </div>
                    )}

                    {/* Back to Login */}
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