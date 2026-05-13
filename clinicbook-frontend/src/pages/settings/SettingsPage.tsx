import { useState, useEffect, useRef } from 'react'
import { useAuthStore } from '@/store'
import { settingsService } from '@/services/settings.service'
import { Save, User, Clock, CalendarOff, Link, Bell, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { getErrorMessage } from '@/utils/error'

const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']

const HOURS = Array.from({ length: 15 }, (_, i) => {
    const h = i + 7
    return { value: `${String(h).padStart(2, '0')}:00`, label: `${String(h).padStart(2, '0')}:00` }
})

const TABS = [
    { id: 'profile', label: 'Profil', icon: User },
    { id: 'working-hours', label: 'Çalışma Saatleri', icon: Clock },
    { id: 'blocked-dates', label: 'Tatil & Bloke Günler', icon: CalendarOff },
    { id: 'booking', label: 'Booking Linki', icon: Link },
    { id: 'notifications', label: 'Bildirimler', icon: Bell },
]

const inputStyle: React.CSSProperties = {
    width: '100%', padding: '10px 14px', borderRadius: 8,
    border: '1px solid #E2E8F0', fontSize: 14, outline: 'none',
    boxSizing: 'border-box', fontFamily: 'inherit', color: '#0F172A', background: '#fff',
}
const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6,
}
const focusIn = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { e.target.style.borderColor = '#6366F1' }
const focusOut = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { e.target.style.borderColor = '#E2E8F0' }

function SaveButton({ onClick, saved, loading }: { onClick: () => void; saved: boolean; loading?: boolean }) {
    return (
        <button onClick={onClick} disabled={loading} style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px',
            borderRadius: 10, border: 'none', cursor: loading ? 'not-allowed' : 'pointer', fontSize: 14,
            fontWeight: 600, fontFamily: 'inherit',
            background: saved ? '#10B981' : 'linear-gradient(135deg, #6366F1, #8B5CF6)',
            color: '#fff', transition: 'all 0.2s', opacity: loading ? 0.7 : 1
        }}>
            {loading ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            {saved ? 'Kaydedildi ✓' : 'Kaydet'}
        </button>
    )
}

// --- TABS ---

function ProfileTab() {
    const { checkAuth } = useAuthStore()
    const [saved, setSaved] = useState(false)
    const [loading, setLoading] = useState(false)
    const [uploading, setUploading] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [form, setForm] = useState({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        address: '',
        profession: '',
        logoUrl: '',
    })

    useEffect(() => {
        const fetch = async () => {
            const data = await settingsService.getProfile()
            setForm({
                firstName: data.firstName || '',
                lastName: data.lastName || '',
                email: data.email || '',
                phone: data.phone || '',
                address: data.address || '',
                profession: data.profession || '',
                logoUrl: data.logoUrl || '',
            })
        }
        fetch()
    }, [])

    const handleSave = async () => {
        setLoading(true)
        try {
            await settingsService.updateProfile(form)
            await checkAuth()
            setSaved(true)
            setTimeout(() => setSaved(false), 2000)
        } catch (err) {
            toast.error(getErrorMessage(err))
        } finally {
            setLoading(false)
        }
    }

    const handleLogoClick = () => {
        fileInputRef.current?.click()
    }

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        if (!file.type.startsWith('image/')) {
            toast.error('Lütfen geçerli bir resim dosyası seçin.')
            return
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error('Logo boyutu 5MB\'dan küçük olmalıdır.')
            return
        }

        setUploading(true)
        try {
            const logoUrl = await settingsService.uploadLogo(file)
            setForm(p => ({ ...p, logoUrl }))
            await checkAuth()
            toast.success('Logo başarıyla yüklendi')
        } catch (err) {
            toast.error(getErrorMessage(err))
        } finally {
            setUploading(false)
        }
    }

    const getLogoUrl = (url?: string) => {
        if (!url) return null
        if (url.startsWith('http')) return url
        const backendOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace('/api', '')
        return `${backendOrigin}${url}`
    }

    const logoUrl = getLogoUrl(form.logoUrl)

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
                <div>
                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0F172A' }}>Profil Bilgileri</h2>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>Klinisyen profili ve iletişim bilgileri</p>
                </div>
                <SaveButton onClick={handleSave} saved={saved} loading={loading} />
            </div>

            {/* Avatar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 32, padding: 20, background: '#F8FAFC', borderRadius: 16, border: '1px solid #E2E8F0' }}>
                <div style={{ 
                    width: 72, height: 72, borderRadius: '50%', 
                    background: logoUrl ? '#fff' : 'linear-gradient(135deg, #6366F1, #EC4899)', 
                    display: 'flex', alignItems: 'center', justifyContent: 'center', 
                    fontSize: 26, fontWeight: 700, color: '#fff', flexShrink: 0,
                    overflow: 'hidden', border: logoUrl ? '1px solid #E2E8F0' : 'none'
                }}>
                    {logoUrl ? (
                        <img src={logoUrl} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                        (form.firstName?.[0] || '') + (form.lastName?.[0] || '')
                    )}
                </div>
                <div>
                    <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#0F172A' }}>{form.firstName} {form.lastName}</p>
                    <p style={{ margin: '2px 0 8px', fontSize: 13, color: '#64748B' }}>{form.email}</p>
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} style={{ display: 'none' }} accept="image/*" />
                    <button 
                        onClick={handleLogoClick}
                        disabled={uploading}
                        style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid #E2E8F0', background: '#fff', fontSize: 12, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit', color: '#374151' }}>
                        {uploading ? 'Yükleniyor...' : 'Logo Yükle'}
                    </button>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {[
                    { key: 'firstName', label: 'Ad', type: 'text', placeholder: 'Ahmet' },
                    { key: 'lastName', label: 'Soyad', type: 'text', placeholder: 'Yılmaz' },
                    { key: 'email', label: 'E-posta', type: 'email', placeholder: 'doktor@email.com', disabled: true },
                    { key: 'phone', label: 'Telefon', type: 'tel', placeholder: '0532 000 0000' },
                ].map(field => (
                    <div key={field.key}>
                        <label style={labelStyle}>{field.label}</label>
                        <input type={field.type} placeholder={field.placeholder} style={{...inputStyle, background: field.disabled ? '#F8FAFC' : '#fff'}}
                               disabled={field.disabled}
                               value={(form as any)[field.key]}
                               onChange={e => setForm(p => ({ ...p, [field.key]: e.target.value }))}
                               onFocus={focusIn} onBlur={focusOut} />
                    </div>
                ))}
                <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>Adres / Klinik</label>
                    <input type="text" placeholder="Klinik adresi..." style={inputStyle}
                           value={form.address}
                           onChange={e => setForm(p => ({ ...p, address: e.target.value }))}
                           onFocus={focusIn} onBlur={focusOut} />
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>Meslek</label>
                    <select style={{ ...inputStyle, cursor: 'pointer' }}
                            value={form.profession}
                            onChange={e => setForm(p => ({ ...p, profession: e.target.value }))}
                            onFocus={focusIn} onBlur={focusOut}>
                        <option value="physiotherapist">Fizyoterapist</option>
                        <option value="dentist">Diş Hekimi</option>
                        <option value="psychologist">Psikolog</option>
                        <option value="doctor">Doktor</option>
                        <option value="dietitian">Diyetisyen</option>
                        <option value="other">Diğer</option>
                    </select>
                </div>
            </div>
        </div>
    )
}

function WorkingHoursTab() {
    const [workingHours, setWorkingHours] = useState<any[]>([])
    const [sessionDuration, setSessionDuration] = useState('45')
    const [bufferTime, setBufferTime] = useState('0')
    const [saved, setSaved] = useState(false)
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        const fetch = async () => {
            const [wh, bs] = await Promise.all([
                settingsService.getWorkingHours(),
                settingsService.getBookingSettings()
            ])
            setWorkingHours(wh)
            setSessionDuration(String(bs.sessionDuration))
            setBufferTime(String(bs.bufferTime))
        }
        fetch()
    }, [])

    const toggleDay = (i: number) =>
        setWorkingHours(prev => prev.map(d => d.dayOfWeek === i ? { ...d, isActive: !d.isActive } : d))

    const updateTime = (i: number, key: 'startTime' | 'endTime', val: string) =>
        setWorkingHours(prev => prev.map(d => d.dayOfWeek === i ? { ...d, [key]: val } : d))

    const handleSave = async () => {
        setLoading(true)
        try {
            await Promise.all([
                settingsService.updateWorkingHours(workingHours),
                settingsService.updateBookingSettings({
                    sessionDuration: parseInt(sessionDuration),
                    bufferTime: parseInt(bufferTime)
                })
            ])
            setSaved(true)
            setTimeout(() => setSaved(false), 2000)
        } catch (err) {
            toast.error(getErrorMessage(err))
        } finally {
            setLoading(false)
        }
    }

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
                <div>
                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0F172A' }}>Çalışma Saatleri</h2>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>Günlük çalışma saatlerinizi ve seans ayarlarını belirleyin</p>
                </div>
                <SaveButton onClick={handleSave} saved={saved} loading={loading} />
            </div>

            {/* Seans Ayarları */}
            <div style={{ background: '#F8FAFC', borderRadius: 16, padding: 20, border: '1px solid #E2E8F0', marginBottom: 24 }}>
                <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 600, color: '#0F172A' }}>Seans Ayarları</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div>
                        <label style={labelStyle}>Seans Süresi</label>
                        <select style={{ ...inputStyle, cursor: 'pointer' }} value={sessionDuration}
                                onChange={e => setSessionDuration(e.target.value)} onFocus={focusIn} onBlur={focusOut}>
                            <option value="15">15 dakika</option>
                            <option value="30">30 dakika</option>
                            <option value="45">45 dakika</option>
                            <option value="60">60 dakika</option>
                            <option value="90">90 dakika</option>
                        </select>
                    </div>
                    <div>
                        <label style={labelStyle}>Seans Arası Buffer</label>
                        <select style={{ ...inputStyle, cursor: 'pointer' }} value={bufferTime}
                                onChange={e => setBufferTime(e.target.value)} onFocus={focusIn} onBlur={focusOut}>
                            <option value="0">Buffer yok</option>
                            <option value="5">5 dakika</option>
                            <option value="10">10 dakika</option>
                            <option value="15">15 dakika</option>
                            <option value="30">30 dakika</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Günlük Saatler */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {DAYS.map((dayName, i) => {
                    const day = workingHours.find(h => h.dayOfWeek === i) || { dayOfWeek: i, isActive: false, startTime: '09:00', endTime: '18:00' }
                    return (
                        <div key={i} style={{
                            display: 'flex', alignItems: 'center', gap: 16,
                            padding: '14px 20px', borderRadius: 12, border: '1px solid #E2E8F0',
                            background: day.isActive ? '#fff' : '#F8FAFC',
                            transition: 'all 0.15s',
                        }}>
                            {/* Toggle */}
                            <div onClick={() => toggleDay(i)} style={{ cursor: 'pointer', width: 42, height: 24, borderRadius: 12, background: day.isActive ? '#6366F1' : '#CBD5E1', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
                                <div style={{ position: 'absolute', top: 3, left: day.isActive ? 21 : 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
                            </div>

                            {/* Gün adı */}
                            <span style={{ width: 90, fontSize: 14, fontWeight: day.isActive ? 600 : 400, color: day.isActive ? '#0F172A' : '#94A3B8', flexShrink: 0 }}>
                                {dayName}
                            </span>

                            {day.isActive ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
                                    <select style={{ ...inputStyle, width: 110 }} value={day.startTime}
                                            onChange={e => updateTime(i, 'startTime', e.target.value)} onFocus={focusIn} onBlur={focusOut}>
                                        {HOURS.map(h => <option key={h.value} value={h.value}>{h.label}</option>)}
                                    </select>
                                    <span style={{ color: '#94A3B8', fontSize: 14, flexShrink: 0 }}>—</span>
                                    <select style={{ ...inputStyle, width: 110 }} value={day.endTime}
                                            onChange={e => updateTime(i, 'endTime', e.target.value)} onFocus={focusIn} onBlur={focusOut}>
                                        {HOURS.map(h => <option key={h.value} value={h.value}>{h.label}</option>)}
                                    </select>
                                </div>
                            ) : (
                                <span style={{ fontSize: 13, color: '#94A3B8' }}>Kapalı</span>
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

function BlockedDatesTab() {
    const [blocked, setBlocked] = useState<any[]>([])
    const [newDate, setNewDate] = useState('')
    const [newReason, setNewReason] = useState('')
    const [loading, setLoading] = useState(false)

    const fetch = async () => {
        const data = await settingsService.getBlockedDates()
        setBlocked(data)
    }

    useEffect(() => { fetch() }, [])

    const addBlocked = async () => {
        if (!newDate) return
        setLoading(true)
        try {
            await settingsService.addBlockedDate(newDate, newReason)
            setNewDate('')
            setNewReason('')
            await fetch()
        } catch (err) {
            toast.error(getErrorMessage(err))
        } finally {
            setLoading(false)
        }
    }

    const removeBlocked = async (id: string) => {
        if (!window.confirm('Bu tarihi kaldırmak istediğinize emin misiniz?')) return
        try {
            await settingsService.deleteBlockedDate(id)
            toast.success('Tarih engeli kaldırıldı')
            await fetch()
        } catch (err) {
            toast.error(getErrorMessage(err))
        }
    }

    const formatDate = (d: string) => new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })

    return (
        <div>
            <div style={{ marginBottom: 28 }}>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0F172A' }}>Tatil & Bloke Günler</h2>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>Bu günlerde online rezervasyon alınmaz</p>
            </div>

            {/* Yeni ekle */}
            <div style={{ background: '#F8FAFC', borderRadius: 16, padding: 20, border: '1px solid #E2E8F0', marginBottom: 24 }}>
                <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 600, color: '#0F172A' }}>Yeni Bloke Tarih</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 12, alignItems: 'flex-end' }}>
                    <div>
                        <label style={labelStyle}>Tarih</label>
                        <input type="date" style={inputStyle} value={newDate}
                               onChange={e => setNewDate(e.target.value)} onFocus={focusIn} onBlur={focusOut} />
                    </div>
                    <div>
                        <label style={labelStyle}>Neden (opsiyonel)</label>
                        <input type="text" placeholder="Tatil, izin..." style={inputStyle} value={newReason}
                               onChange={e => setNewReason(e.target.value)} onFocus={focusIn} onBlur={focusOut} />
                    </div>
                    <button onClick={addBlocked} disabled={loading} style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', color: '#fff', cursor: loading ? 'not-allowed' : 'pointer', fontSize: 14, fontWeight: 600, fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
                        {loading ? '...' : '+ Ekle'}
                    </button>
                </div>
            </div>

            {/* Liste */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {blocked.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '40px 0', color: '#94A3B8' }}>
                        <div style={{ fontSize: 32, marginBottom: 8 }}>📅</div>
                        <p style={{ margin: 0, fontSize: 14 }}>Bloke tarih yok</p>
                    </div>
                )}
                {blocked.map(b => (
                    <div key={b.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderRadius: 12, border: '1px solid #E2E8F0', background: '#fff' }}>
                        <div>
                            <div style={{ fontSize: 14, fontWeight: 600, color: '#0F172A', textTransform: 'capitalize' }}>{formatDate(b.date)}</div>
                            {b.reason && <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>{b.reason}</div>}
                        </div>
                        <button onClick={() => removeBlocked(b.id)}
                                style={{ background: '#FFF5F5', border: '1px solid #FEE2E2', borderRadius: 8, padding: '6px 12px', color: '#EF4444', cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: 'inherit' }}>
                            Kaldır
                        </button>
                    </div>
                ))}
            </div>
        </div>
    )
}

function BookingTab() {
    const { user } = useAuthStore()
    const [saved, setSaved] = useState(false)
    const [loading, setLoading] = useState(false)
    const [welcomeMsg, setWelcomeMsg] = useState('')
    
    useEffect(() => {
        const fetch = async () => {
            const data = await settingsService.getBookingSettings()
            setWelcomeMsg(data.welcomeMessage || '')
        }
        fetch()
    }, [])

    const slug = user?.slug ?? 'klinisyen'
    const bookingUrl = `${window.location.origin}/booking/${slug}`

    const handleSave = async () => {
        setLoading(true)
        try {
            await settingsService.updateBookingSettings({ welcomeMessage: welcomeMsg })
            setSaved(true)
            setTimeout(() => setSaved(false), 2000)
        } catch (err) {
            toast.error(getErrorMessage(err))
        } finally {
            setLoading(false)
        }
    }

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
                <div>
                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0F172A' }}>Booking Linki</h2>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>Hastalarınızla paylaşacağınız rezervasyon sayfası</p>
                </div>
                <SaveButton onClick={handleSave} saved={saved} loading={loading} />
            </div>

            {/* Link Kutusu */}
            <div style={{ background: '#EEF2FF', borderRadius: 16, padding: 20, border: '1px solid #C7D2FE', marginBottom: 24 }}>
                <p style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 600, color: '#4338CA' }}>Booking URL'iniz</p>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <div style={{ flex: 1, padding: '10px 16px', borderRadius: 8, background: '#fff', border: '1px solid #C7D2FE', fontSize: 14, color: '#0F172A', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {bookingUrl}
                    </div>
                    <button onClick={() => navigator.clipboard.writeText(bookingUrl).then(() => toast.success('Link kopyalandı'))}
                            style={{ padding: '10px 16px', borderRadius: 8, border: 'none', background: '#6366F1', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit', flexShrink: 0 }}>
                        Kopyala
                    </button>
                </div>
            </div>

            <div>
                <label style={labelStyle}>Karşılama Mesajı</label>
                <textarea
                    value={welcomeMsg}
                    onChange={e => setWelcomeMsg(e.target.value)}
                    rows={3}
                    style={{ ...inputStyle, resize: 'vertical', minHeight: 80 } as React.CSSProperties}
                    onFocus={focusIn} onBlur={focusOut}
                />
                <p style={{ fontSize: 12, color: '#94A3B8', marginTop: 6 }}>Booking sayfasında hastalara gösterilir.</p>
            </div>
        </div>
    )
}

function NotificationsTab() {
    const [settings, setSettings] = useState<any>(null)
    const [saved, setSaved] = useState(false)
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        const fetch = async () => {
            const data = await settingsService.getNotificationSettings()
            setSettings(data)
        }
        fetch()
    }, [])

    const toggle = (key: string) =>
        setSettings((p: any) => ({ ...p, [key]: !p[key] }))

    const handleSave = async () => {
        setLoading(true)
        try {
            await settingsService.updateNotificationSettings(settings)
            setSaved(true)
            setTimeout(() => setSaved(false), 2000)
        } catch (err) {
            toast.error(getErrorMessage(err))
        } finally {
            setLoading(false)
        }
    }

    const rows = [
        { key: 'emailConfirm', label: 'Randevu Onayı', sub: 'Yeni randevu oluşturulunca e-posta', channel: '✉️ Email' },
        { key: 'smsConfirm', label: 'Randevu Onayı', sub: 'Yeni randevu oluşturulunca SMS', channel: '📱 SMS' },
        { key: 'emailReminder24', label: 'Hatırlatma (24 saat)', sub: 'Randevudan 24 saat önce e-posta', channel: '✉️ Email' },
        { key: 'smsReminder1', label: 'Hatırlatma (1 saat)', sub: 'Randevudan 1 saat önce SMS', channel: '📱 SMS' },
        { key: 'emailCancel', label: 'İptal Bildirimi', sub: 'Randevu iptal edilince e-posta', channel: '✉️ Email' },
        { key: 'emailNoShow', label: 'No-Show Takibi', sub: 'Gelmedi işaretlenince e-posta', channel: '✉️ Email' },
    ]

    if(!settings) return null

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
                <div>
                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0F172A' }}>Bildirim Ayarları</h2>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: '#64748B' }}>Activepieces otomasyon akışları</p>
                </div>
                <SaveButton onClick={handleSave} saved={saved} loading={loading} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {rows.map(row => (
                    <div key={row.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderRadius: 12, border: '1px solid #E2E8F0', background: '#fff' }}>
                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                            <span style={{ fontSize: 16 }}>{row.channel.split(' ')[0]}</span>
                            <div>
                                <div style={{ fontSize: 14, fontWeight: 600, color: '#0F172A' }}>{row.label}</div>
                                <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>{row.sub}</div>
                            </div>
                        </div>
                        <div onClick={() => toggle(row.key)}
                             style={{ cursor: 'pointer', width: 42, height: 24, borderRadius: 12, background: settings[row.key] ? '#6366F1' : '#CBD5E1', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}>
                            <div style={{ position: 'absolute', top: 3, left: settings[row.key] ? 21 : 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default function SettingsPage() {
    const [activeTab, setActiveTab] = useState('profile')

    const tabContent: Record<string, React.ReactNode> = {
        'profile': <ProfileTab />,
        'working-hours': <WorkingHoursTab />,
        'blocked-dates': <BlockedDatesTab />,
        'booking': <BookingTab />,
        'notifications': <NotificationsTab />,
    }

    return (
        <div style={{ padding: 32, fontFamily: "'Outfit', sans-serif", minHeight: '100vh', background: '#F0F4F8' }}>
            <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

            <div style={{ marginBottom: 28 }}>
                <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: '#0F172A' }}>Ayarlar</h1>
                <p style={{ margin: '4px 0 0', fontSize: 14, color: '#64748B' }}>Klinik ve profil ayarlarınızı yönetin</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 24 }}>
                {/* Sidebar */}
                <div style={{ background: '#fff', borderRadius: 16, padding: 8, border: '1px solid #E2E8F0', boxShadow: '0 1px 4px rgba(0,0,0,0.04)', height: 'fit-content' }}>
                    {TABS.map(tab => {
                        const Icon = tab.icon
                        const isActive = activeTab === tab.id
                        return (
                            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
                                width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                                padding: '10px 12px', borderRadius: 8, border: 'none', cursor: 'pointer',
                                fontFamily: 'inherit', fontSize: 14, fontWeight: isActive ? 600 : 400,
                                background: isActive ? '#EEF2FF' : 'transparent',
                                color: isActive ? '#6366F1' : '#64748B',
                                transition: 'all 0.15s', textAlign: 'left',
                            }}>
                                <Icon size={16} />
                                {tab.label}
                            </button>
                        )
                    })}
                </div>

                {/* Content */}
                <div style={{ background: '#fff', borderRadius: 16, padding: 28, border: '1px solid #E2E8F0', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                    {tabContent[activeTab]}
                </div>
            </div>
        </div>
    )
}
